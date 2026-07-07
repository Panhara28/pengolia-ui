'use client'

import DashboardLayout from '@/app/dashboard-layout'
import { SeverityBadge } from '@/components/ui/badge-severity'
import { EnvironmentBadge } from '@/components/ui/badge-environment'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorState } from '@/components/common/error-state'
import { Pagination } from '@/components/common/pagination'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useToast } from '@/components/ui/toast'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { useProjects } from '@/hooks/use-projects'
import { Plus, Eye, Zap, Search, Trash2, X } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import type { ApiError, CreateProjectRequest, ProjectEnvironment } from '@/lib/api/types'

const ENVIRONMENTS: ProjectEnvironment[] = ['Local', 'Staging', 'QA', 'Internal']

export default function ProjectsPage() {
  return (
    <Suspense fallback={null}>
      <ProjectsPageInner />
    </Suspense>
  )
}

function ProjectsPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const searchFromUrl = searchParams.get('search') ?? ''
  const page = Number(searchParams.get('page') ?? '1') || 1

  const { projects, total, pages, pageSize, isLoading, error, refetch, createProject, removeProject } =
    useProjects({ search: searchFromUrl || undefined, page })
  const { toast } = useToast()

  const [showCreate, setShowCreate] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Typing updates this immediately (instant, responsive input); the URL
  // (and therefore the actual API call) only follows 300ms after typing
  // stops, so fast typists don't fire a request per keystroke.
  const [searchInput, setSearchInput] = useState(searchFromUrl)
  const debouncedSearch = useDebouncedValue(searchInput, 300)

  useEffect(() => {
    if (debouncedSearch === searchFromUrl) return
    const params = new URLSearchParams(searchParams.toString())
    if (debouncedSearch) params.set('search', debouncedSearch)
    else params.delete('search')
    params.delete('page')
    router.replace(`/projects?${params.toString()}`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  // Keep the input in sync if the URL changes some other way (back/forward
  // navigation, a link with ?search= on it) while the user isn't typing.
  useEffect(() => {
    setSearchInput(searchFromUrl)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchFromUrl])

  const setPage = (nextPage: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(nextPage))
    router.replace(`/projects?${params.toString()}`)
  }

  // If a delete drops the current page past the new last page, snap back
  // instead of showing an empty page with a stale "Page N of M" control.
  useEffect(() => {
    if (!isLoading && pages >= 1 && page > pages) setPage(pages)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, pages, page])

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await removeProject(deleteTarget)
      toast('Project deleted')
      setDeleteTarget(null)
    } catch (err) {
      toast((err as ApiError).detail ?? 'Failed to delete project', 'error')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <DashboardLayout>
      <div className="flex-1 p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Projects</h1>
            <p className="text-muted-foreground">Manage your security testing projects</p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="w-5 h-5" />
            New Project
          </button>
        </div>

        {/* Search */}
        <div className="mb-6 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search projects by name or URL..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-card border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>

        {error ? (
          <ErrorState message={error.detail} onRetry={refetch} />
        ) : isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-64" />
            ))}
          </div>
        ) : projects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <div key={project.id} className="bg-card border border-border rounded-lg p-6 hover:border-primary/50 transition-colors">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-foreground mb-1">{project.name}</h3>
                    <p className="text-sm text-muted-foreground truncate">{project.target_url}</p>
                  </div>
                  <SeverityBadge severity={project.risk_level} />
                </div>

                <div className="space-y-3 py-4 border-y border-border">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Environment</span>
                    <EnvironmentBadge environment={project.environment} />
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Status</span>
                    <span className="font-bold text-foreground">{project.status}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Scope Confirmed</span>
                    <span className="font-bold text-foreground">{project.scope_confirmed ? 'Yes' : 'No'}</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                  <span>Created:</span>
                  <span>{new Date(project.created_at).toLocaleDateString()}</span>
                </div>

                <div className="mt-4 flex gap-2">
                  <Link
                    href={`/scans/new?projectId=${project.id}`}
                    className="flex-1 px-3 py-2 bg-primary text-primary-foreground rounded font-medium hover:opacity-90 transition-opacity text-center text-sm flex items-center justify-center gap-1"
                  >
                    <Zap className="w-4 h-4" />
                    Scan
                  </Link>
                  <button
                    onClick={() => setDeleteTarget(project.id)}
                    className="px-3 py-2 bg-muted text-foreground rounded font-medium hover:bg-destructive/10 hover:text-destructive transition-colors text-sm flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="No projects found" description="Create a project to get started" icon={Eye} />
        )}

        {!error && !isLoading && (
          <Pagination page={page} pages={pages} total={total} pageSize={pageSize} onPageChange={setPage} />
        )}
      </div>

      {showCreate && (
        <CreateProjectDialog
          onClose={() => setShowCreate(false)}
          onCreate={async (data) => {
            try {
              await createProject(data)
              toast('Project created')
              setShowCreate(false)
            } catch (err) {
              throw err
            }
          }}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete project"
        description="This will permanently remove the project and its association with past scans. This action cannot be undone."
        confirmLabel="Delete"
        destructive
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  )
}

function CreateProjectDialog({
  onClose,
  onCreate,
}: {
  onClose: () => void
  onCreate: (data: CreateProjectRequest) => Promise<void>
}) {
  const [name, setName] = useState('')
  const [targetUrl, setTargetUrl] = useState('')
  const [environment, setEnvironment] = useState<ProjectEnvironment>('Local')
  const [description, setDescription] = useState('')
  const [scopeConfirmed, setScopeConfirmed] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldError, setFieldError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setFieldError(null)
    setIsSubmitting(true)
    try {
      await onCreate({
        name,
        target_url: targetUrl,
        environment,
        description: description || undefined,
        scope_confirmed: scopeConfirmed,
      })
    } catch (err) {
      const apiError = err as ApiError
      setError(apiError.detail ?? 'Failed to create project')
      if (apiError.field === 'target_url') setFieldError(apiError.detail)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-card border border-border rounded-lg shadow-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-foreground">New Project</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 px-4 py-3 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Target URL</label>
            <input
              required
              type="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="http://localhost:3000"
              className={`w-full px-4 py-2 bg-input border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                fieldError ? 'border-destructive' : 'border-border'
              }`}
            />
            {fieldError && <p className="text-xs text-destructive mt-1">{fieldError}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Environment</label>
            <select
              value={environment}
              onChange={(e) => setEnvironment(e.target.value as ProjectEnvironment)}
              className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              {ENVIRONMENTS.map((env) => (
                <option key={env} value={env}>
                  {env}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={scopeConfirmed}
              onChange={(e) => setScopeConfirmed(e.target.checked)}
              className="w-4 h-4 rounded border-border"
            />
            I confirm I have authorization to test this target
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg font-medium text-foreground border border-border hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg font-medium bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-60"
            >
              {isSubmitting ? 'Creating…' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
