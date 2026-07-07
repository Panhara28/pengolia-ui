import { clearTokens, getAccessToken } from '@/lib/token-storage'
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

async function request<T>(
  path: string,
  options: { method: string; body?: unknown } = { method: 'GET' },
): Promise<T> {
  const token = getAccessToken()
  const isAuthPath = path.startsWith('/auth/')

  const headers: Record<string, string> = {}
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: options.method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw { status: 0, detail: 'Unable to reach the server. Check your connection and try again.' } satisfies ApiError
  }

  if (response.status === 401 && !isAuthPath) {
    clearTokens()
    if (typeof window !== 'undefined') {
      window.location.href = '/login'
    }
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

export async function apiClientBlob(path: string): Promise<Blob> {
  const token = getAccessToken()
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`${BASE_URL}${path}`, { headers })
  if (!response.ok) {
    const body = await parseResponseBody(response)
    throw buildApiError(response.status, body)
  }
  return response.blob()
}
