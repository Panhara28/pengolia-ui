import { apiClient } from '@/lib/api/client'
import {
  clearTokens,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from '@/lib/token-storage'
import type { AuthLoginResponse, AuthRegisterRequest, User } from '@/lib/api/types'

export async function login(email: string, password: string): Promise<User> {
  const res = await apiClient.post<AuthLoginResponse>('/auth/login', { email, password })
  setAccessToken(res.access_token)
  setRefreshToken(res.refresh_token)
  return res.user
}

export async function register(data: AuthRegisterRequest): Promise<User> {
  const res = await apiClient.post<AuthLoginResponse>('/auth/register', data)
  setAccessToken(res.access_token)
  setRefreshToken(res.refresh_token)
  return res.user
}

export async function refreshToken(): Promise<void> {
  const refresh_token = getRefreshToken()
  if (!refresh_token) throw { status: 401, detail: 'No refresh token available' }
  const res = await apiClient.post<{ access_token: string; refresh_token: string }>('/auth/refresh', {
    refresh_token,
  })
  setAccessToken(res.access_token)
  setRefreshToken(res.refresh_token)
}

export async function getCurrentUser(): Promise<User> {
  return apiClient.get<User>('/auth/me')
}

export async function logout(): Promise<void> {
  try {
    await apiClient.post('/auth/logout')
  } finally {
    clearTokens()
  }
}
