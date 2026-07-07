import { apiClient } from '@/lib/api/client'
import {
  SCAN_STATUS_LABEL_TO_WIRE,
  SCAN_STATUS_WIRE_TO_LABEL,
  SCAN_TYPE_LABEL_TO_WIRE,
  SCAN_TYPE_WIRE_TO_LABEL,
  type CreateScanRequest,
  type PaginatedResponse,
  type Scan,
  type ScanCreateResult,
  type ScanLogEntry,
  type ScanSummary,
} from '@/lib/api/types'

interface RawScan extends Omit<Scan, 'scan_type' | 'status'> {
  scan_type: string
  status: string
}

interface RawScanCreateResult extends Omit<ScanCreateResult, 'status'> {
  status: string
}

interface RawScanSummary extends Omit<ScanSummary, 'status'> {
  status: string
}

function mapScan(raw: RawScan): Scan {
  return {
    ...raw,
    scan_type: SCAN_TYPE_WIRE_TO_LABEL[raw.scan_type] ?? raw.scan_type,
    status: SCAN_STATUS_WIRE_TO_LABEL[raw.status] ?? raw.status,
  } as Scan
}

export interface ListScansParams {
  page?: number
  page_size?: number
  project_id?: string
  status_filter?: Scan['status']
}

export async function listScans(params: ListScansParams = {}): Promise<PaginatedResponse<Scan>> {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.page_size) query.set('page_size', String(params.page_size))
  if (params.project_id) query.set('project_id', params.project_id)
  if (params.status_filter) query.set('status_filter', SCAN_STATUS_LABEL_TO_WIRE[params.status_filter])

  const raw = await apiClient.get<PaginatedResponse<RawScan>>(`/scans?${query.toString()}`)
  return { ...raw, items: raw.items.map(mapScan) }
}

export async function getScan(id: string): Promise<Scan> {
  const raw = await apiClient.get<RawScan>(`/scans/${id}`)
  return mapScan(raw)
}

export async function createScan(data: CreateScanRequest): Promise<ScanCreateResult> {
  const raw = await apiClient.post<RawScanCreateResult>('/scans', {
    ...data,
    scan_type: SCAN_TYPE_LABEL_TO_WIRE[data.scan_type],
  })
  return { ...raw, status: SCAN_STATUS_WIRE_TO_LABEL[raw.status] ?? raw.status } as ScanCreateResult
}

export async function cancelScan(id: string): Promise<Scan> {
  const raw = await apiClient.post<RawScan>(`/scans/${id}/cancel`)
  return mapScan(raw)
}

export async function rerunScan(id: string): Promise<ScanCreateResult> {
  const raw = await apiClient.post<RawScanCreateResult>(`/scans/${id}/rerun`)
  return { ...raw, status: SCAN_STATUS_WIRE_TO_LABEL[raw.status] ?? raw.status } as ScanCreateResult
}

export async function getScanLogs(id: string): Promise<ScanLogEntry[]> {
  return apiClient.get<ScanLogEntry[]>(`/scans/${id}/logs`)
}

export async function getScanSummary(id: string): Promise<ScanSummary> {
  const raw = await apiClient.get<RawScanSummary>(`/scans/${id}/summary`)
  return { ...raw, status: SCAN_STATUS_WIRE_TO_LABEL[raw.status] ?? raw.status } as ScanSummary
}
