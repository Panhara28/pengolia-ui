import { getAccessToken } from '@/lib/token-storage'

export function isAuthenticated(): boolean {
  return getAccessToken() !== null
}
