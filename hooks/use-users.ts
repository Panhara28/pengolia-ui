'use client'

import { useCallback, useEffect, useState } from 'react'
import * as usersApi from '@/lib/api/users'
import type { ApiError, CreateUserRequest, UpdateUserRequest, User } from '@/lib/api/types'

export const USERS_PAGE_SIZE = 20

export function useUsers(params: usersApi.ListUsersParams = {}) {
  const [users, setUsers] = useState<User[]>([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)

  const search = params.search
  const page = params.page ?? 1

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await usersApi.listUsers({ search, page, page_size: USERS_PAGE_SIZE })
      setUsers(res.items)
      setTotal(res.total)
      setPages(res.pages)
    } catch (err) {
      setError(err as ApiError)
    } finally {
      setIsLoading(false)
    }
  }, [search, page])

  useEffect(() => {
    load()
  }, [load])

  const createUser = useCallback(
    async (data: CreateUserRequest) => {
      const created = await usersApi.createUser(data)
      await load()
      return created
    },
    [load],
  )

  const updateUser = useCallback(
    async (id: string, data: UpdateUserRequest) => {
      const updated = await usersApi.updateUser(id, data)
      await load()
      return updated
    },
    [load],
  )

  return {
    users,
    total,
    pages,
    page,
    pageSize: USERS_PAGE_SIZE,
    isLoading,
    error,
    refetch: load,
    createUser,
    updateUser,
  }
}
