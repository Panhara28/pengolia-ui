import { apiClient } from '@/lib/api/client'
import {
  FINDING_CONFIDENCE_WIRE_TO_LABEL,
  FINDING_SEVERITY_LABEL_TO_WIRE,
  FINDING_SEVERITY_WIRE_TO_LABEL,
  FINDING_STATUS_LABEL_TO_WIRE,
  FINDING_STATUS_WIRE_TO_LABEL,
  type Finding,
  type PaginatedResponse,
  type UpdateFindingRequest,
} from '@/lib/api/types'

interface RawFinding extends Omit<Finding, 'severity' | 'confidence' | 'status'> {
  severity: string
  confidence: string
  status: string
}

function mapFinding(raw: RawFinding): Finding {
  return {
    ...raw,
    severity: FINDING_SEVERITY_WIRE_TO_LABEL[raw.severity] ?? raw.severity,
    confidence: FINDING_CONFIDENCE_WIRE_TO_LABEL[raw.confidence] ?? raw.confidence,
    status: FINDING_STATUS_WIRE_TO_LABEL[raw.status] ?? raw.status,
  } as Finding
}

export interface ListFindingsParams {
  page?: number
  page_size?: number
  severity?: Finding['severity']
  status_filter?: Finding['status']
  owasp_category?: string
  project_id?: string
  scan_id?: string
  search?: string
}

export async function listFindings(params: ListFindingsParams = {}): Promise<PaginatedResponse<Finding>> {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.page_size) query.set('page_size', String(params.page_size))
  if (params.severity) query.set('severity', FINDING_SEVERITY_LABEL_TO_WIRE[params.severity])
  if (params.status_filter) query.set('status_filter', FINDING_STATUS_LABEL_TO_WIRE[params.status_filter])
  if (params.owasp_category) query.set('owasp_category', params.owasp_category)
  if (params.project_id) query.set('project_id', params.project_id)
  if (params.scan_id) query.set('scan_id', params.scan_id)
  if (params.search) query.set('search', params.search)

  const raw = await apiClient.get<PaginatedResponse<RawFinding>>(`/findings?${query.toString()}`)
  return { ...raw, items: raw.items.map(mapFinding) }
}

export async function getFinding(id: string): Promise<Finding> {
  const raw = await apiClient.get<RawFinding>(`/findings/${id}`)
  return mapFinding(raw)
}

export async function updateFinding(id: string, data: UpdateFindingRequest): Promise<Finding> {
  const raw = await apiClient.patch<RawFinding>(`/findings/${id}`, {
    ...data,
    status: data.status ? FINDING_STATUS_LABEL_TO_WIRE[data.status] : undefined,
  })
  return mapFinding(raw)
}

export async function markFixed(id: string): Promise<Finding> {
  const raw = await apiClient.post<RawFinding>(`/findings/${id}/mark-fixed`)
  return mapFinding(raw)
}

export async function markFalsePositive(id: string, reason: string): Promise<Finding> {
  const raw = await apiClient.post<RawFinding>(`/findings/${id}/mark-false-positive`, { reason })
  return mapFinding(raw)
}

export async function acceptRisk(id: string): Promise<Finding> {
  const raw = await apiClient.post<RawFinding>(`/findings/${id}/accept-risk`)
  return mapFinding(raw)
}
