'use client'

import { useCallback, useEffect, useState } from 'react'
import * as findingsApi from '@/lib/api/findings'
import type { ApiError, Finding, UpdateFindingRequest } from '@/lib/api/types'

export const FINDINGS_PAGE_SIZE = 20

export function useFindings(params: findingsApi.ListFindingsParams = {}) {
  const [findings, setFindings] = useState<Finding[]>([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)

  const { severity, status_filter, owasp_category, project_id, scan_id, search } = params
  const page = params.page ?? 1

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await findingsApi.listFindings({
        severity,
        status_filter,
        owasp_category,
        project_id,
        scan_id,
        search,
        page,
        page_size: FINDINGS_PAGE_SIZE,
      })
      setFindings(res.items)
      setTotal(res.total)
      setPages(res.pages)
    } catch (err) {
      setError(err as ApiError)
    } finally {
      setIsLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [severity, status_filter, owasp_category, project_id, scan_id, search, page])

  useEffect(() => {
    load()
  }, [load])

  const updateFinding = useCallback(
    async (id: string, data: UpdateFindingRequest) => {
      const updated = await findingsApi.updateFinding(id, data)
      await load()
      return updated
    },
    [load],
  )

  const markFixed = useCallback(
    async (id: string) => {
      const updated = await findingsApi.markFixed(id)
      await load()
      return updated
    },
    [load],
  )

  const markFalsePositive = useCallback(
    async (id: string, reason: string) => {
      const updated = await findingsApi.markFalsePositive(id, reason)
      await load()
      return updated
    },
    [load],
  )

  const acceptRisk = useCallback(
    async (id: string) => {
      const updated = await findingsApi.acceptRisk(id)
      await load()
      return updated
    },
    [load],
  )

  return {
    findings,
    total,
    pages,
    page,
    pageSize: FINDINGS_PAGE_SIZE,
    isLoading,
    error,
    refetch: load,
    updateFinding,
    markFixed,
    markFalsePositive,
    acceptRisk,
  }
}
