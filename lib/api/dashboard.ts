import { apiClient } from '@/lib/api/client'
import {
  SCAN_STATUS_WIRE_TO_LABEL,
  SCAN_TYPE_WIRE_TO_LABEL,
  OWASP_COVERAGE_STATUS_WIRE_TO_LABEL,
  type DashboardOwaspCoverageItem,
  type DashboardRecentScan,
  type DashboardRiskTrendPoint,
  type DashboardSeverityDistribution,
  type DashboardSummary,
} from '@/lib/api/types'

interface RawDashboardSummary {
  total_projects: number
  total_scans: number
  open_findings: number
  critical_issues: number
  last_scan_status: string | null
  average_risk_score: number
}

export async function getSummary(): Promise<DashboardSummary> {
  const raw = await apiClient.get<RawDashboardSummary>('/dashboard/summary')
  return {
    ...raw,
    last_scan_status: raw.last_scan_status ? SCAN_STATUS_WIRE_TO_LABEL[raw.last_scan_status] : null,
  }
}

interface RawRecentScan {
  id: string
  project_id: string
  scan_type: string
  status: string
  risk_score: number
  created_at: string
}

export async function getRecentScans(limit = 10): Promise<DashboardRecentScan[]> {
  const raw = await apiClient.get<RawRecentScan[]>(`/dashboard/recent-scans?limit=${limit}`)
  return raw.map((s) => ({
    ...s,
    scan_type: SCAN_TYPE_WIRE_TO_LABEL[s.scan_type] ?? s.scan_type,
    status: SCAN_STATUS_WIRE_TO_LABEL[s.status] ?? s.status,
  })) as DashboardRecentScan[]
}

export async function getSeverityDistribution(): Promise<DashboardSeverityDistribution> {
  return apiClient.get<DashboardSeverityDistribution>('/dashboard/severity-distribution')
}

interface RawOwaspCoverageItem {
  code: string
  name: string
  coverage_status: string
  finding_count: number
}

export async function getOwaspCoverage(): Promise<DashboardOwaspCoverageItem[]> {
  const raw = await apiClient.get<RawOwaspCoverageItem[]>('/dashboard/owasp-coverage')
  return raw.map((c) => ({
    ...c,
    coverage_status: OWASP_COVERAGE_STATUS_WIRE_TO_LABEL[c.coverage_status] ?? c.coverage_status,
  })) as DashboardOwaspCoverageItem[]
}

export async function getRiskTrend(limit = 30): Promise<DashboardRiskTrendPoint[]> {
  return apiClient.get<DashboardRiskTrendPoint[]>(`/dashboard/risk-trend?limit=${limit}`)
}
