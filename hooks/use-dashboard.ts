'use client'

import { useCallback, useEffect, useState } from 'react'
import * as dashboardApi from '@/lib/api/dashboard'
import type {
  ApiError,
  DashboardOwaspCoverageItem,
  DashboardRecentScan,
  DashboardSeverityDistribution,
  DashboardSummary,
} from '@/lib/api/types'

interface DashboardData {
  summary: DashboardSummary | null
  recentScans: DashboardRecentScan[]
  severityDistribution: DashboardSeverityDistribution | null
  owaspCoverage: DashboardOwaspCoverageItem[]
}

export function useDashboard() {
  const [data, setData] = useState<DashboardData>({
    summary: null,
    recentScans: [],
    severityDistribution: null,
    owaspCoverage: [],
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [summary, recentScans, severityDistribution, owaspCoverage] = await Promise.all([
        dashboardApi.getSummary(),
        dashboardApi.getRecentScans(5),
        dashboardApi.getSeverityDistribution(),
        dashboardApi.getOwaspCoverage(),
      ])
      setData({ summary, recentScans, severityDistribution, owaspCoverage })
    } catch (err) {
      setError(err as ApiError)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return { ...data, isLoading, error, refetch: load }
}
