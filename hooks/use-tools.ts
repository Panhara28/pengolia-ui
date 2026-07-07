'use client'

import { useCallback, useEffect, useState } from 'react'
import * as toolsApi from '@/lib/api/tools'
import type { ApiError, ToolIntegration, UpdateToolRequest } from '@/lib/api/types'

export function useTools() {
  const [tools, setTools] = useState<ToolIntegration[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      setTools(await toolsApi.listTools())
    } catch (err) {
      setError(err as ApiError)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const updateTool = useCallback(
    async (id: string, data: UpdateToolRequest) => {
      const updated = await toolsApi.updateTool(id, data)
      await load()
      return updated
    },
    [load],
  )

  const testConnection = useCallback(
    async (id: string) => {
      const result = await toolsApi.testConnection(id)
      await load()
      return result
    },
    [load],
  )

  return { tools, isLoading, error, refetch: load, updateTool, testConnection }
}
