'use client'

import DashboardLayout from '@/app/dashboard-layout'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorState } from '@/components/common/error-state'
import { Pagination } from '@/components/common/pagination'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useToast } from '@/components/ui/toast'
import { useReports } from '@/hooks/use-reports'
import { useScans } from '@/hooks/use-scans'
import { FileText, Download, Plus, Trash2, X } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import type { ApiError } from '@/lib/api/types'

export default function ReportsPage() {
  return (
    <Suspense fallback={null}>
      <ReportsPageInner />
    </Suspense>
  )
}

function ReportsPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const page = Number(searchParams.get('page') ?? '1') || 1

  const { reports, total, pages, pageSize, isLoading, error, refetch, generateReport, removeReport, downloadReport } =
    useReports({ page })
  const { toast } = useToast()

  const setPage = (nextPage: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(nextPage))
    router.replace(`/reports?${params.toString()}`)
  }

  useEffect(() => {
    if (!isLoading && pages >= 1 && page > pages) setPage(pages)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, pages, page])

  const [showGenerate, setShowGenerate] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  const handleDownload = async (reportId: string, format: 'pdf' | 'html', name: string) => {
    setDownloadingId(reportId)
    try {
      await downloadReport(reportId, format, name)
    } catch (err) {
      toast((err as ApiError).detail ?? 'Failed to download report', 'error')
    } finally {
      setDownloadingId(null)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await removeReport(deleteTarget)
      toast('Report deleted')
      setDeleteTarget(null)
    } catch (err) {
      toast((err as ApiError).detail ?? 'Failed to delete report', 'error')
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
            <h1 className="text-3xl font-bold text-foreground mb-2">Security Reports</h1>
            <p className="text-muted-foreground">Review and download security assessment reports</p>
          </div>
          <button
            onClick={() => setShowGenerate(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="w-5 h-5" />
            Generate Report
          </button>
        </div>

        {/* Reports List */}
        {error ? (
          <ErrorState message={error.detail} onRetry={refetch} />
        ) : isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-40" />
            ))}
          </div>
        ) : reports.length > 0 ? (
          <div className="space-y-4">
            {reports.map((report) => (
              <div key={report.id} className="bg-card border border-border rounded-lg p-6 hover:border-primary/50 transition-colors">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <FileText className="w-5 h-5 text-primary" />
                      <h3 className="text-lg font-bold text-foreground">{report.name}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">Format: {report.format}</p>
                  </div>
                  <button
                    onClick={() => setDeleteTarget(report.id)}
                    className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-4 border-y border-border mb-4">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Generated</p>
                    <p className="font-bold text-foreground">{new Date(report.generated_at).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Risk Score</p>
                    <p
                      className={`font-bold text-lg ${
                        report.risk_score >= 80
                          ? 'text-red-500'
                          : report.risk_score >= 60
                            ? 'text-orange-500'
                            : report.risk_score >= 40
                              ? 'text-amber-500'
                              : 'text-green-500'
                      }`}
                    >
                      {report.risk_score}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Findings</p>
                    <p className="font-bold text-foreground">{report.total_findings}</p>
                  </div>
                </div>

                {report.executive_summary && (
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{report.executive_summary}</p>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={() => handleDownload(report.id, 'pdf', report.name)}
                    disabled={downloadingId === report.id}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-muted text-foreground text-sm font-medium rounded hover:bg-muted/80 transition-colors disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    Download PDF
                  </button>
                  <button
                    onClick={() => handleDownload(report.id, 'html', report.name)}
                    disabled={downloadingId === report.id}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-muted text-foreground text-sm font-medium rounded hover:bg-muted/80 transition-colors disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    Download HTML
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="No reports generated yet" description="Generate a report from a completed scan" icon={FileText} />
        )}

        {!error && !isLoading && (
          <Pagination page={page} pages={pages} total={total} pageSize={pageSize} onPageChange={setPage} />
        )}
      </div>

      {showGenerate && (
        <GenerateReportDialog
          onClose={() => setShowGenerate(false)}
          onGenerate={async (scanId, name) => {
            await generateReport(scanId, name)
            toast('Report generated')
            setShowGenerate(false)
          }}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete report"
        description="This will permanently remove the report file. This action cannot be undone."
        confirmLabel="Delete"
        destructive
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  )
}

function GenerateReportDialog({
  onClose,
  onGenerate,
}: {
  onClose: () => void
  onGenerate: (scanId: string, name?: string) => Promise<void>
}) {
  const { scans, isLoading } = useScans({ status_filter: 'Completed' })
  const [scanId, setScanId] = useState('')
  const [name, setName] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!scanId) return
    setIsSubmitting(true)
    setError(null)
    try {
      await onGenerate(scanId, name || undefined)
    } catch (err) {
      setError((err as ApiError).detail ?? 'Failed to generate report')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={onClose}>
      <div className="w-full max-w-md bg-card border border-border rounded-lg shadow-2xl p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-foreground">Generate Report</h2>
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
            <label className="block text-sm font-medium text-foreground mb-2">Completed Scan</label>
            {isLoading ? (
              <p className="text-sm text-muted-foreground">Loading scans…</p>
            ) : scans.length === 0 ? (
              <p className="text-sm text-muted-foreground">No completed scans available yet.</p>
            ) : (
              <select
                required
                value={scanId}
                onChange={(e) => setScanId(e.target.value)}
                className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                <option value="" disabled>
                  Select a scan
                </option>
                {scans.map((scan) => (
                  <option key={scan.id} value={scan.id}>
                    {scan.scan_type} — {scan.target_url}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Report Name (optional)</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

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
              disabled={isSubmitting || !scanId}
              className="px-4 py-2 rounded-lg font-medium bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-60"
            >
              {isSubmitting ? 'Generating…' : 'Generate'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
