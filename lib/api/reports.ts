import { apiClient, apiClientBlob } from '@/lib/api/client'
import {
  REPORT_FORMAT_WIRE_TO_LABEL,
  type PaginatedResponse,
  type Report,
} from '@/lib/api/types'

interface RawReport extends Omit<Report, 'format'> {
  format: string
}

function mapReport(raw: RawReport): Report {
  return { ...raw, format: REPORT_FORMAT_WIRE_TO_LABEL[raw.format] ?? raw.format } as Report
}

export interface ListReportsParams {
  page?: number
  page_size?: number
}

export async function listReports(params: ListReportsParams = {}): Promise<PaginatedResponse<Report>> {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.page_size) query.set('page_size', String(params.page_size))

  const raw = await apiClient.get<PaginatedResponse<RawReport>>(`/reports?${query.toString()}`)
  return { ...raw, items: raw.items.map(mapReport) }
}

export async function generateReport(scan_id: string, name?: string): Promise<Report> {
  const raw = await apiClient.post<RawReport>('/reports/generate', { scan_id, name })
  return mapReport(raw)
}

export async function getReport(id: string): Promise<Report> {
  const raw = await apiClient.get<RawReport>(`/reports/${id}`)
  return mapReport(raw)
}

export async function deleteReport(id: string): Promise<void> {
  await apiClient.delete<void>(`/reports/${id}`)
}

export async function downloadReport(id: string, format: 'pdf' | 'html', filename: string): Promise<void> {
  const blob = await apiClientBlob(`/reports/${id}/download/${format}`)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${filename}.${format}`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
