import { apiClient } from '@/lib/api/client'
import {
  SCAN_TYPE_LABEL_TO_WIRE,
  SCAN_TYPE_WIRE_TO_LABEL,
  type ScanDefaultSettings,
  type SecurityScopeSettings,
  type Setting,
} from '@/lib/api/types'

interface RawScanDefaultSettings extends Omit<ScanDefaultSettings, 'default_scan_type'> {
  default_scan_type: string
}

export async function listSettings(): Promise<Setting[]> {
  return apiClient.get<Setting[]>('/settings')
}

export async function updateSetting(key: string, value_json: Record<string, unknown>, description?: string): Promise<Setting> {
  return apiClient.patch<Setting>('/settings', { key, value_json, description })
}

export async function getSecurityScope(): Promise<SecurityScopeSettings> {
  return apiClient.get<SecurityScopeSettings>('/settings/security-scope')
}

export async function updateSecurityScope(data: SecurityScopeSettings): Promise<SecurityScopeSettings> {
  return apiClient.patch<SecurityScopeSettings>('/settings/security-scope', data)
}

export async function getScanDefaults(): Promise<ScanDefaultSettings> {
  const raw = await apiClient.get<RawScanDefaultSettings>('/settings/scan-defaults')
  return {
    ...raw,
    default_scan_type: SCAN_TYPE_WIRE_TO_LABEL[raw.default_scan_type] ?? raw.default_scan_type,
  } as ScanDefaultSettings
}

export async function updateScanDefaults(data: ScanDefaultSettings): Promise<ScanDefaultSettings> {
  const raw = await apiClient.patch<RawScanDefaultSettings>('/settings/scan-defaults', {
    ...data,
    default_scan_type: SCAN_TYPE_LABEL_TO_WIRE[data.default_scan_type],
  })
  return {
    ...raw,
    default_scan_type: SCAN_TYPE_WIRE_TO_LABEL[raw.default_scan_type] ?? raw.default_scan_type,
  } as ScanDefaultSettings
}
