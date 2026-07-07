'use client'

import { useCallback, useEffect, useState } from 'react'
import * as reportsApi from '@/lib/api/reports'
import type { ApiError, Report } from '@/lib/api/types'

export function useReports() {
  const [reports, setReports] = useState<Report[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await reportsApi.listReports()
      setReports(res.items)
    } catch (err) {
      setError(err as ApiError)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const generateReport = useCallback(
    async (scan_id: string, name?: string) => {
      const created = await reportsApi.generateReport(scan_id, name)
      await load()
      return created
    },
    [load],
  )

  const removeReport = useCallback(
    async (id: string) => {
      await reportsApi.deleteReport(id)
      await load()
    },
    [load],
  )

  const downloadReport = useCallback((id: string, format: 'pdf' | 'html', filename: string) => {
    return reportsApi.downloadReport(id, format, filename)
  }, [])

  return { reports, isLoading, error, refetch: load, generateReport, removeReport, downloadReport }
}
