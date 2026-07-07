import { apiClient } from '@/lib/api/client'
import {
  TOOL_STATUS_WIRE_TO_LABEL,
  type ToolIntegration,
  type UpdateToolRequest,
} from '@/lib/api/types'

interface RawTool extends Omit<ToolIntegration, 'status'> {
  status: string
}

function mapTool(raw: RawTool): ToolIntegration {
  return { ...raw, status: TOOL_STATUS_WIRE_TO_LABEL[raw.status] ?? raw.status } as ToolIntegration
}

export async function listTools(): Promise<ToolIntegration[]> {
  const raw = await apiClient.get<RawTool[]>('/tools')
  return raw.map(mapTool)
}

export async function getTool(id: string): Promise<ToolIntegration> {
  const raw = await apiClient.get<RawTool>(`/tools/${id}`)
  return mapTool(raw)
}

export async function updateTool(id: string, data: UpdateToolRequest): Promise<ToolIntegration> {
  const raw = await apiClient.patch<RawTool>(`/tools/${id}`, data)
  return mapTool(raw)
}

export async function testConnection(id: string): Promise<{ status: string; detail: string }> {
  const raw = await apiClient.post<{ status: string; detail: string }>(`/tools/${id}/test-connection`)
  return { status: TOOL_STATUS_WIRE_TO_LABEL[raw.status] ?? raw.status, detail: raw.detail }
}
