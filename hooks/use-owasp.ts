'use client'

import { useCallback, useEffect, useState } from 'react'
import * as owaspApi from '@/lib/api/owasp'
import type { ApiError, OWASPCategory, OWASPCoverageItem } from '@/lib/api/types'

export function useOwasp() {
  const [categories, setCategories] = useState<OWASPCategory[]>([])
  const [coverage, setCoverage] = useState<OWASPCoverageItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [categoriesData, coverageData] = await Promise.all([
        owaspApi.listCategories(),
        owaspApi.getCoverage(),
      ])
      setCategories(categoriesData)
      setCoverage(coverageData)
    } catch (err) {
      setError(err as ApiError)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return { categories, coverage, isLoading, error, refetch: load }
}
