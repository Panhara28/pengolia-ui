'use client'

import { useCallback, useEffect, useState } from 'react'
import * as projectsApi from '@/lib/api/projects'
import type { ApiError, CreateProjectRequest, Project, UpdateProjectRequest } from '@/lib/api/types'

export const PROJECTS_PAGE_SIZE = 12

export function useProjects(params: projectsApi.ListProjectsParams = {}) {
  const [projects, setProjects] = useState<Project[]>([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)

  const search = params.search
  const statusFilter = params.status_filter
  const page = params.page ?? 1

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await projectsApi.listProjects({
        search,
        status_filter: statusFilter,
        page,
        page_size: PROJECTS_PAGE_SIZE,
      })
      setProjects(res.items)
      setTotal(res.total)
      setPages(res.pages)
    } catch (err) {
      setError(err as ApiError)
    } finally {
      setIsLoading(false)
    }
  }, [search, statusFilter, page])

  useEffect(() => {
    load()
  }, [load])

  const createProject = useCallback(async (data: CreateProjectRequest) => {
    const created = await projectsApi.createProject(data)
    await load()
    return created
  }, [load])

  const updateProject = useCallback(async (id: string, data: UpdateProjectRequest) => {
    const updated = await projectsApi.updateProject(id, data)
    await load()
    return updated
  }, [load])

  const removeProject = useCallback(async (id: string) => {
    await projectsApi.deleteProject(id)
    await load()
  }, [load])

  const confirmScope = useCallback(async (id: string) => {
    const updated = await projectsApi.confirmScope(id)
    await load()
    return updated
  }, [load])

  return {
    projects,
    total,
    pages,
    page,
    pageSize: PROJECTS_PAGE_SIZE,
    isLoading,
    error,
    refetch: load,
    createProject,
    updateProject,
    removeProject,
    confirmScope,
  }
}
