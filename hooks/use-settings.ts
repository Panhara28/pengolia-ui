'use client'

import { useCallback, useEffect, useState } from 'react'
import * as settingsApi from '@/lib/api/settings'
import type { ApiError, ScanDefaultSettings, SecurityScopeSettings } from '@/lib/api/types'

export function useSettings() {
  const [securityScope, setSecurityScope] = useState<SecurityScopeSettings | null>(null)
  const [scanDefaults, setScanDefaults] = useState<ScanDefaultSettings | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [scope, defaults] = await Promise.all([settingsApi.getSecurityScope(), settingsApi.getScanDefaults()])
      setSecurityScope(scope)
      setScanDefaults(defaults)
    } catch (err) {
      setError(err as ApiError)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const saveSecurityScope = useCallback(async (data: SecurityScopeSettings) => {
    const updated = await settingsApi.updateSecurityScope(data)
    setSecurityScope(updated)
    return updated
  }, [])

  const saveScanDefaults = useCallback(async (data: ScanDefaultSettings) => {
    const updated = await settingsApi.updateScanDefaults(data)
    setScanDefaults(updated)
    return updated
  }, [])

  return { securityScope, scanDefaults, isLoading, error, refetch: load, saveSecurityScope, saveScanDefaults }
}
