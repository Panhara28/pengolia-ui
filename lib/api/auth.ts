import { apiClient } from '@/lib/api/client'
import type { AuthLoginResponse, AuthRegisterRequest, User } from '@/lib/api/types'

// Tokens are set as httpOnly cookies by the backend (Set-Cookie on the
// response) -- nothing to read or store in JS. `credentials: 'include'` in
// lib/api/client.ts is what makes the browser send/receive them.

export async function login(email: string, password: string): Promise<User> {
  const res = await apiClient.post<AuthLoginResponse>('/auth/login', { email, password })
  return res.user
}

export async function register(data: AuthRegisterRequest): Promise<User> {
  const res = await apiClient.post<AuthLoginResponse>('/auth/register', data)
  return res.user
}

export async function refreshToken(): Promise<void> {
  await apiClient.post('/auth/refresh')
}

export async function getCurrentUser(): Promise<User> {
  return apiClient.get<User>('/auth/me')
}

export interface UpdateProfileRequest {
  full_name?: string
  password?: string
}

export async function updateProfile(data: UpdateProfileRequest): Promise<User> {
  return apiClient.patch<User>('/auth/me', data)
}

export async function logout(): Promise<void> {
  await apiClient.post('/auth/logout')
}
