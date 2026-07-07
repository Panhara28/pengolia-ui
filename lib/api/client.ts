import type { ApiError } from '@/lib/api/types'

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000/api/v1'

function buildApiError(status: number, body: unknown): ApiError {
  if (body && typeof body === 'object' && 'detail' in body) {
    const record = body as { detail?: unknown; code?: unknown; field?: unknown }
    return {
      status,
      detail: typeof record.detail === 'string' ? record.detail : 'Something went wrong',
      code: typeof record.code === 'string' ? record.code : undefined,
      field: typeof record.field === 'string' ? record.field : null,
    }
  }
  return { status, detail: `Request failed with status ${status}` }
}

async function parseResponseBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

// Only these are exempt from the refresh-and-retry flow: a 401 here means
// "wrong credentials" or "refresh token itself is invalid", not "access
// token expired" -- /auth/me, /auth/logout etc. still need to go through it.
const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh']

let refreshPromise: Promise<boolean> | null = null

// Dedupes concurrent 401s into a single /auth/refresh call so a burst of
// requests with an expired token doesn't each race to refresh separately.
// Tokens live in httpOnly cookies now -- the browser sends/receives them
// automatically via credentials:'include', nothing to read/write in JS.
async function refreshAccessToken(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(`${BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        })
        return response.ok
      } catch {
        return false
      } finally {
        refreshPromise = null
      }
    })()
  }
  return refreshPromise
}

function redirectToLogin() {
  // Guard against a reload loop: since there's no client-readable cookie to
  // check before calling /auth/me, this fires on every unauthenticated
  // mount -- including on /login itself, which legitimately 401s. Without
  // this check, a hard navigation to the page you're already on triggers
  // another mount, another 401, another "redirect", forever.
  if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
    window.location.href = '/login'
  }
}

async function request<T>(
  path: string,
  options: { method: string; body?: unknown } = { method: 'GET' },
  isRetry = false,
): Promise<T> {
  const isPublicAuthPath = PUBLIC_AUTH_PATHS.some((p) => path.startsWith(p))

  const headers: Record<string, string> = {}
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: options.method,
      headers,
      credentials: 'include',
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw { status: 0, detail: 'Unable to reach the server. Check your connection and try again.' } satisfies ApiError
  }

  if (response.status === 401 && !isPublicAuthPath) {
    if (!isRetry) {
      const refreshed = await refreshAccessToken()
      if (refreshed) {
        return request<T>(path, options, true)
      }
    }
    redirectToLogin()
  }

  const body = await parseResponseBody(response)

  if (!response.ok) {
    throw buildApiError(response.status, body)
  }

  return body as T
}

export const apiClient = {
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body: body ?? {} }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body: body ?? {} }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}

export function apiBaseUrl(): string {
  return BASE_URL
}

export async function apiClientBlob(path: string, isRetry = false): Promise<Blob> {
  const response = await fetch(`${BASE_URL}${path}`, { credentials: 'include' })

  if (response.status === 401) {
    if (!isRetry) {
      const refreshed = await refreshAccessToken()
      if (refreshed) return apiClientBlob(path, true)
    }
    redirectToLogin()
  }

  if (!response.ok) {
    const body = await parseResponseBody(response)
    throw buildApiError(response.status, body)
  }
  return response.blob()
}
