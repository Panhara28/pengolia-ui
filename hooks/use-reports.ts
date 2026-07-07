'use client'

import { useCallback, useEffect, useState } from 'react'
import * as reportsApi from '@/lib/api/reports'
import type { ApiError, Report } from '@/lib/api/types'

export const REPORTS_PAGE_SIZE = 20

export function useReports(params: reportsApi.ListReportsParams = {}) {
  const [reports, setReports] = useState<Report[]>([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)

  const page = params.page ?? 1

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await reportsApi.listReports({ page, page_size: REPORTS_PAGE_SIZE })
      setReports(res.items)
      setTotal(res.total)
      setPages(res.pages)
    } catch (err) {
      setError(err as ApiError)
    } finally {
      setIsLoading(false)
    }
  }, [page])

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

  return {
    reports,
    total,
    pages,
    page,
    pageSize: REPORTS_PAGE_SIZE,
    isLoading,
    error,
    refetch: load,
    generateReport,
    removeReport,
    downloadReport,
  }
}
