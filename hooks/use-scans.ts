'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import * as scansApi from '@/lib/api/scans'
import type { ApiError, CreateScanRequest, Scan, ScanLogEntry, ScanSummary } from '@/lib/api/types'

const ACTIVE_STATUSES: Scan['status'][] = ['Queued', 'Running']
const POLL_INTERVAL_MS = 4000
export const SCANS_PAGE_SIZE = 20

export function useScans(params: scansApi.ListScansParams = {}) {
  const [scans, setScans] = useState<Scan[]>([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)

  const projectId = params.project_id
  const statusFilter = params.status_filter
  const page = params.page ?? 1

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await scansApi.listScans({
        project_id: projectId,
        status_filter: statusFilter,
        page,
        page_size: SCANS_PAGE_SIZE,
      })
      setScans(res.items)
      setTotal(res.total)
      setPages(res.pages)
    } catch (err) {
      setError(err as ApiError)
    } finally {
      setIsLoading(false)
    }
  }, [projectId, statusFilter, page])

  useEffect(() => {
    load()
  }, [load])

  const createScan = useCallback(async (data: CreateScanRequest) => {
    return scansApi.createScan(data)
  }, [])

  const cancelScan = useCallback(
    async (id: string) => {
      const updated = await scansApi.cancelScan(id)
      await load()
      return updated
    },
    [load],
  )

  const rerunScan = useCallback(async (id: string) => {
    return scansApi.rerunScan(id)
  }, [])

  return {
    scans,
    total,
    pages,
    page,
    pageSize: SCANS_PAGE_SIZE,
    isLoading,
    error,
    refetch: load,
    createScan,
    cancelScan,
    rerunScan,
  }
}

export function useScan(id: string | undefined) {
  const [scan, setScan] = useState<Scan | null>(null)
  const [summary, setSummary] = useState<ScanSummary | null>(null)
  const [logs, setLogs] = useState<ScanLogEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const load = useCallback(async () => {
    if (!id) return
    try {
      const [scanData, summaryData, logsData] = await Promise.all([
        scansApi.getScan(id),
        scansApi.getScanSummary(id).catch(() => null),
        scansApi.getScanLogs(id).catch(() => []),
      ])
      setScan(scanData)
      setSummary(summaryData)
      setLogs(logsData)
      setError(null)
    } catch (err) {
      setError(err as ApiError)
    } finally {
      setIsLoading(false)
    }
  }, [id])

  useEffect(() => {
    setIsLoading(true)
    load()
  }, [load])

  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    if (scan && ACTIVE_STATUSES.includes(scan.status)) {
      intervalRef.current = setInterval(load, POLL_INTERVAL_MS)
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [scan, load])

  const cancelScan = useCallback(async () => {
    if (!id) return
    const updated = await scansApi.cancelScan(id)
    setScan(updated)
    return updated
  }, [id])

  const rerunScan = useCallback(async () => {
    if (!id) return
    return scansApi.rerunScan(id)
  }, [id])

  return { scan, summary, logs, isLoading, error, refetch: load, cancelScan, rerunScan }
}
