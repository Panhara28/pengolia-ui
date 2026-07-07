import { apiClient } from '@/lib/api/client'
import {
  PROJECT_ENVIRONMENT_LABEL_TO_WIRE,
  PROJECT_ENVIRONMENT_WIRE_TO_LABEL,
  PROJECT_STATUS_LABEL_TO_WIRE,
  PROJECT_STATUS_WIRE_TO_LABEL,
  RISK_LEVEL_WIRE_TO_LABEL,
  type CreateProjectRequest,
  type PaginatedResponse,
  type Project,
  type UpdateProjectRequest,
} from '@/lib/api/types'

interface RawProject extends Omit<Project, 'environment' | 'status' | 'risk_level'> {
  environment: string
  status: string
  risk_level: string
}

function mapProject(raw: RawProject): Project {
  return {
    ...raw,
    environment: PROJECT_ENVIRONMENT_WIRE_TO_LABEL[raw.environment] ?? raw.environment,
    status: PROJECT_STATUS_WIRE_TO_LABEL[raw.status] ?? raw.status,
    risk_level: RISK_LEVEL_WIRE_TO_LABEL[raw.risk_level] ?? raw.risk_level,
  } as Project
}

export interface ListProjectsParams {
  page?: number
  page_size?: number
  search?: string
  status_filter?: Project['status']
}

export async function listProjects(
  params: ListProjectsParams = {},
): Promise<PaginatedResponse<Project>> {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.page_size) query.set('page_size', String(params.page_size))
  if (params.search) query.set('search', params.search)
  if (params.status_filter) query.set('status_filter', PROJECT_STATUS_LABEL_TO_WIRE[params.status_filter])

  const raw = await apiClient.get<PaginatedResponse<RawProject>>(`/projects?${query.toString()}`)
  return { ...raw, items: raw.items.map(mapProject) }
}

export async function getProject(id: string): Promise<Project> {
  const raw = await apiClient.get<RawProject>(`/projects/${id}`)
  return mapProject(raw)
}

export async function createProject(data: CreateProjectRequest): Promise<Project> {
  const raw = await apiClient.post<RawProject>('/projects', {
    ...data,
    environment: PROJECT_ENVIRONMENT_LABEL_TO_WIRE[data.environment],
  })
  return mapProject(raw)
}

export async function updateProject(id: string, data: UpdateProjectRequest): Promise<Project> {
  const raw = await apiClient.patch<RawProject>(`/projects/${id}`, {
    ...data,
    environment: data.environment ? PROJECT_ENVIRONMENT_LABEL_TO_WIRE[data.environment] : undefined,
    status: data.status ? PROJECT_STATUS_LABEL_TO_WIRE[data.status] : undefined,
  })
  return mapProject(raw)
}

export async function deleteProject(id: string): Promise<void> {
  await apiClient.delete<void>(`/projects/${id}`)
}

export async function confirmScope(id: string, confirmed = true): Promise<Project> {
  const raw = await apiClient.post<RawProject>(`/projects/${id}/confirm-scope`, { confirmed })
  return mapProject(raw)
}
