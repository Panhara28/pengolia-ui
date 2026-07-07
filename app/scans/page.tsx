'use client'

import DashboardLayout from '@/app/dashboard-layout'
import { StatusBadge } from '@/components/ui/badge-status'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorState } from '@/components/common/error-state'
import { Pagination } from '@/components/common/pagination'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useToast } from '@/components/ui/toast'
import { useScans } from '@/hooks/use-scans'
import { Eye, RotateCcw, X, Plus, Zap } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import type { ApiError, ScanStatus } from '@/lib/api/types'

const STATUSES: ScanStatus[] = ['Queued', 'Running', 'Completed', 'Failed', 'Cancelled']

export default function ScansPage() {
  return (
    <Suspense fallback={null}>
      <ScansPageInner />
    </Suspense>
  )
}

function ScansPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const statusFilter = (searchParams.get('status') as ScanStatus | null) ?? null
  const page = Number(searchParams.get('page') ?? '1') || 1

  const { scans, total, pages, pageSize, isLoading, error, refetch, cancelScan, rerunScan } = useScans({
    status_filter: statusFilter ?? undefined,
    page,
  })
  const { toast } = useToast()

  const [cancelTarget, setCancelTarget] = useState<string | null>(null)
  const [isCancelling, setIsCancelling] = useState(false)

  const setStatusFilter = (status: ScanStatus | null) => {
    const params = new URLSearchParams(searchParams.toString())
    if (status) params.set('status', status)
    else params.delete('status')
    params.delete('page')
    router.replace(`/scans?${params.toString()}`)
  }

  const setPage = (nextPage: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(nextPage))
    router.replace(`/scans?${params.toString()}`)
  }

  useEffect(() => {
    if (!isLoading && pages >= 1 && page > pages) setPage(pages)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, pages, page])

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return '-'
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}m ${secs}s`
  }

  const handleRerun = async (id: string) => {
    try {
      const result = await rerunScan(id)
      toast('Scan re-run started')
      router.push(`/scans/${result.id}`)
    } catch (err) {
      toast((err as ApiError).detail ?? 'Failed to re-run scan', 'error')
    }
  }

  const handleCancel = async () => {
    if (!cancelTarget) return
    setIsCancelling(true)
    try {
      await cancelScan(cancelTarget)
      toast('Scan cancelled')
      setCancelTarget(null)
    } catch (err) {
      toast((err as ApiError).detail ?? 'Failed to cancel scan', 'error')
    } finally {
      setIsCancelling(false)
    }
  }

  return (
    <DashboardLayout>
      <div className="flex-1 p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Scans</h1>
            <p className="text-muted-foreground">Manage and monitor your security scans</p>
          </div>
          <Link
            href="/scans/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="w-5 h-5" />
            New Scan
          </Link>
        </div>

        {/* Status Filter */}
        <div className="flex gap-2 mb-6 flex-wrap">
          <button
            onClick={() => setStatusFilter(null)}
            className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
              statusFilter === null
                ? 'bg-primary text-primary-foreground'
                : 'bg-card border border-border text-foreground hover:border-primary/50'
            }`}
          >
            All Scans
          </button>
          {STATUSES.map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                statusFilter === status
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card border border-border text-foreground hover:border-primary/50'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        {error ? (
          <ErrorState message={error.detail} onRetry={refetch} />
        ) : isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : scans.length > 0 ? (
          <div className="bg-card border border-border rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50 border-b border-border">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-muted-foreground">Target</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-muted-foreground">Type</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-muted-foreground">Status</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-muted-foreground">Progress</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-muted-foreground">Risk</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-muted-foreground">Duration</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {scans.map((scan) => (
                    <tr key={scan.id} className="hover:bg-muted/50 transition-colors">
                      <td className="px-6 py-4 text-sm text-foreground">
                        {(() => {
                          try {
                            return new URL(scan.target_url).hostname
                          } catch {
                            return scan.target_url
                          }
                        })()}
                      </td>
                      <td className="px-6 py-4 text-sm text-foreground">{scan.scan_type}</td>
                      <td className="px-6 py-4">
                        <StatusBadge status={scan.status} />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-primary transition-all" style={{ width: `${scan.progress}%` }} />
                          </div>
                          <span className="text-xs text-muted-foreground w-8 text-right">{scan.progress}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {scan.risk_score > 0 ? (
                          <span
                            className={`text-sm font-bold ${
                              scan.risk_score >= 80
                                ? 'text-red-500'
                                : scan.risk_score >= 60
                                  ? 'text-orange-500'
                                  : scan.risk_score >= 40
                                    ? 'text-amber-500'
                                    : 'text-green-500'
                            }`}
                          >
                            {scan.risk_score}
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {formatDuration(scan.duration_seconds)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/scans/${scan.id}`}
                            className="p-2 text-muted-foreground hover:text-primary hover:bg-muted rounded transition-colors"
                            title="View details"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          {scan.status === 'Completed' && (
                            <button
                              onClick={() => handleRerun(scan.id)}
                              className="p-2 text-muted-foreground hover:text-primary hover:bg-muted rounded transition-colors"
                              title="Re-run scan"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          )}
                          {(scan.status === 'Running' || scan.status === 'Queued') && (
                            <button
                              onClick={() => setCancelTarget(scan.id)}
                              className="p-2 text-muted-foreground hover:text-red-500 hover:bg-muted rounded transition-colors"
                              title="Cancel scan"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <EmptyState title="No scans found" description="Start a new scan to see it here" icon={Zap} />
        )}

        {!error && !isLoading && (
          <Pagination page={page} pages={pages} total={total} pageSize={pageSize} onPageChange={setPage} />
        )}
      </div>

      <ConfirmDialog
        open={cancelTarget !== null}
        title="Cancel scan"
        description="This will stop the running scan. Any findings gathered so far will be preserved."
        confirmLabel="Cancel Scan"
        destructive
        isLoading={isCancelling}
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </DashboardLayout>
  )
}
