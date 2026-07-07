import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const BASE_URL = 'http://localhost:8000/api/v1'

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function emptyResponse(status: number) {
  return new Response(null, { status })
}

/** Fresh import per test: `client.ts` keeps a module-scoped `refreshPromise`
 * singleton for deduping concurrent refreshes, which would otherwise leak
 * state between tests. */
async function freshClient() {
  vi.resetModules()
  return import('./client')
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn())
  // jsdom throws on direct `window.location.href = ...` assignment in some
  // configurations; stub out a plain mutable object instead so we can both
  // set it (production code) and assert on it (tests).
  // @ts-expect-error -- deliberately replacing location for the test
  delete window.location
  // @ts-expect-error -- minimal stand-in, only `href`/`pathname` are used
  window.location = { href: '', pathname: '/dashboard' }
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('apiClient basic requests', () => {
  it('GET parses a successful JSON response', async () => {
    const { apiClient } = await freshClient()
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ id: '1', name: 'Test Project' }))

    const result = await apiClient.get<{ id: string; name: string }>('/projects/1')

    expect(result).toEqual({ id: '1', name: 'Test Project' })
    expect(fetch).toHaveBeenCalledWith(
      `${BASE_URL}/projects/1`,
      expect.objectContaining({ method: 'GET', credentials: 'include' }),
    )
  })

  it('POST sends Content-Type and a JSON body', async () => {
    const { apiClient } = await freshClient()
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ ok: true }))

    await apiClient.post('/projects', { name: 'New Project' })

    const [, init] = vi.mocked(fetch).mock.calls[0]
    expect(init?.method).toBe('POST')
    expect(init?.credentials).toBe('include')
    expect((init?.headers as Record<string, string>)['Content-Type']).toBe('application/json')
    expect(init?.body).toBe(JSON.stringify({ name: 'New Project' }))
  })

  it('throws a shaped ApiError for non-2xx responses with a detail/code/field body', async () => {
    const { apiClient } = await freshClient()
    vi.mocked(fetch).mockResolvedValueOnce(
      jsonResponse({ detail: 'Target is not allowed', code: 'UNSAFE_TARGET_BLOCKED', field: 'target_url' }, 403),
    )

    await expect(apiClient.post('/scans', {})).rejects.toEqual({
      status: 403,
      detail: 'Target is not allowed',
      code: 'UNSAFE_TARGET_BLOCKED',
      field: 'target_url',
    })
  })

  it('falls back to a generic message for a non-JSON error body', async () => {
    const { apiClient } = await freshClient()
    vi.mocked(fetch).mockResolvedValueOnce(new Response('Internal Server Error', { status: 500 }))

    await expect(apiClient.get('/dashboard/summary')).rejects.toMatchObject({
      status: 500,
      detail: expect.stringContaining('500'),
    })
  })

  it('surfaces a network failure as a status-0 ApiError instead of throwing raw', async () => {
    const { apiClient } = await freshClient()
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError('Failed to fetch'))

    await expect(apiClient.get('/dashboard/summary')).rejects.toMatchObject({
      status: 0,
      detail: expect.stringContaining('Unable to reach the server'),
    })
  })
})

describe('401 refresh-and-retry', () => {
  it('refreshes once and retries the original request on a protected-path 401', async () => {
    const { apiClient } = await freshClient()
    vi.mocked(fetch)
      .mockResolvedValueOnce(emptyResponse(401)) // original request
      .mockResolvedValueOnce(emptyResponse(200)) // /auth/refresh succeeds
      .mockResolvedValueOnce(jsonResponse({ email: 'admin@example.com' })) // retried request

    const result = await apiClient.get<{ email: string }>('/auth/me')

    expect(result).toEqual({ email: 'admin@example.com' })
    expect(fetch).toHaveBeenCalledTimes(3)
    expect(vi.mocked(fetch).mock.calls[1][0]).toBe(`${BASE_URL}/auth/refresh`)
  })

  it('redirects to /login when refresh itself fails, without looping', async () => {
    const { apiClient } = await freshClient()
    vi.mocked(fetch)
      .mockResolvedValueOnce(emptyResponse(401)) // original request
      .mockResolvedValueOnce(emptyResponse(401)) // /auth/refresh also fails

    await expect(apiClient.get('/auth/me')).rejects.toMatchObject({ status: 401 })
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(window.location.href).toBe('/login')
  })

  it('does not redirect again if already on /login (guards the reload loop)', async () => {
    window.location.pathname = '/login'
    const { apiClient } = await freshClient()
    vi.mocked(fetch)
      .mockResolvedValueOnce(emptyResponse(401))
      .mockResolvedValueOnce(emptyResponse(401))

    await expect(apiClient.get('/auth/me')).rejects.toMatchObject({ status: 401 })
    expect(window.location.href).toBe('')
  })

  it('does not attempt a refresh for a 401 on a public auth path', async () => {
    const { apiClient } = await freshClient()
    vi.mocked(fetch).mockResolvedValueOnce(
      jsonResponse({ detail: 'Invalid email or password', code: 'INVALID_CREDENTIALS', field: null }, 401),
    )

    await expect(apiClient.post('/auth/login', { email: 'x', password: 'y' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    })
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('dedupes concurrent 401s into a single /auth/refresh call', async () => {
    const { apiClient } = await freshClient()
    // Both retries return the same shape -- which physical request resolves
    // first isn't guaranteed, so the assertions below only check aggregate
    // behavior (both succeeded, refresh happened exactly once), not which
    // response landed on which of the two concurrent calls.
    vi.mocked(fetch).mockImplementation(async (url) => {
      if (url === `${BASE_URL}/auth/refresh`) return emptyResponse(200)
      if (url === `${BASE_URL}/projects` || url === `${BASE_URL}/scans`) {
        const priorCalls = vi.mocked(fetch).mock.calls.filter(([u]) => u === url).length
        return priorCalls <= 1 ? emptyResponse(401) : jsonResponse({ ok: true })
      }
      throw new Error(`unexpected fetch to ${url}`)
    })

    const [a, b] = await Promise.all([apiClient.get('/projects'), apiClient.get('/scans')])

    expect(a).toEqual({ ok: true })
    expect(b).toEqual({ ok: true })
    const refreshCalls = vi.mocked(fetch).mock.calls.filter(([url]) => url === `${BASE_URL}/auth/refresh`)
    expect(refreshCalls).toHaveLength(1)
  })
})
