import { apiClient } from '@/lib/api/client'
import {
  USER_ROLE_LABEL_TO_WIRE,
  USER_ROLE_WIRE_TO_LABEL,
  type CreateUserRequest,
  type PaginatedResponse,
  type UpdateUserRequest,
  type User,
} from '@/lib/api/types'

interface RawUser extends Omit<User, 'role'> {
  role: string
}

function mapUser(raw: RawUser): User {
  return { ...raw, role: USER_ROLE_WIRE_TO_LABEL[raw.role] ?? raw.role } as User
}

export interface ListUsersParams {
  page?: number
  page_size?: number
  search?: string
}

export async function listUsers(params: ListUsersParams = {}): Promise<PaginatedResponse<User>> {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.page_size) query.set('page_size', String(params.page_size))
  if (params.search) query.set('search', params.search)

  const raw = await apiClient.get<PaginatedResponse<RawUser>>(`/users?${query.toString()}`)
  return { ...raw, items: raw.items.map(mapUser) }
}

export async function createUser(data: CreateUserRequest): Promise<User> {
  const raw = await apiClient.post<RawUser>('/users', {
    ...data,
    role: USER_ROLE_LABEL_TO_WIRE[data.role],
  })
  return mapUser(raw)
}

export async function updateUser(id: string, data: UpdateUserRequest): Promise<User> {
  const raw = await apiClient.patch<RawUser>(`/users/${id}`, {
    ...data,
    role: data.role ? USER_ROLE_LABEL_TO_WIRE[data.role] : undefined,
  })
  return mapUser(raw)
}
