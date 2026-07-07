'use client'

import DashboardLayout from '@/app/dashboard-layout'
import { SeverityBadge } from '@/components/ui/badge-severity'
import { StatusBadge } from '@/components/ui/badge-status'
import { ErrorState } from '@/components/common/error-state'
import { Skeleton } from '@/components/ui/skeleton'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useToast } from '@/components/ui/toast'
import { useScan } from '@/hooks/use-scans'
import { useEffect, useState } from 'react'
import { Calendar, Clock, AlertCircle, CheckCircle2, RotateCcw, X } from 'lucide-react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import * as findingsApi from '@/lib/api/findings'
import * as owaspApi from '@/lib/api/owasp'
import type { ApiError, Finding, FindingSeverity, OWASPCategory } from '@/lib/api/types'

export default function ScanDetailsPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { toast } = useToast()
  const { scan, summary, logs, isLoading, error, refetch, cancelScan, rerunScan } = useScan(params.id)
  const [activeTab, setActiveTab] = useState<'overview' | 'findings' | 'owasp' | 'logs'>('overview')
  const [findings, setFindings] = useState<Finding[]>([])
  const [categories, setCategories] = useState<OWASPCategory[]>([])
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)

  useEffect(() => {
    if (!scan) return
    findingsApi.listFindings({ scan_id: scan.id, page_size: 100 }).then((res) => setFindings(res.items))
    owaspApi.listCategories().then(setCategories)
  }, [scan?.id, scan?.status])

  if (error) {
    return (
      <DashboardLayout>
        <div className="flex-1 p-8">
          <ErrorState message={error.detail} onRetry={refetch} />
        </div>
      </DashboardLayout>
    )
  }

  if (isLoading || !scan) {
    return (
      <DashboardLayout>
        <div className="flex-1 p-8 space-y-4">
          <Skeleton className="h-10 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        </div>
      </DashboardLayout>
    )
  }

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return '-'
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}m ${secs}s`
  }

  const severityStats: Record<FindingSeverity, number> = {
    Critical: findings.filter((f) => f.severity === 'Critical').length,
    High: findings.filter((f) => f.severity === 'High').length,
    Medium: findings.filter((f) => f.severity === 'Medium').length,
    Low: findings.filter((f) => f.severity === 'Low').length,
    Informational: findings.filter((f) => f.severity === 'Informational').length,
  }

  const handleRerun = async () => {
    try {
      const result = await rerunScan()
      if (result) {
        toast('Scan re-run started')
        router.push(`/scans/${result.id}`)
      }
    } catch (err) {
      toast((err as ApiError).detail ?? 'Failed to re-run scan', 'error')
    }
  }

  const handleCancel = async () => {
    setIsCancelling(true)
    try {
      await cancelScan()
      toast('Scan cancelled')
      setShowCancelConfirm(false)
    } catch (err) {
      toast((err as ApiError).detail ?? 'Failed to cancel scan', 'error')
    } finally {
      setIsCancelling(false)
    }
  }

  const findingsByCategory = (code: string) => findings.filter((f) => f.owasp_category === code)

  return (
    <DashboardLayout>
      <div className="flex-1 p-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">Scan {scan.scan_type}</h1>
              <p className="text-muted-foreground">
                {(() => {
                  try {
                    return new URL(scan.target_url).hostname
                  } catch {
                    return scan.target_url
                  }
                })()}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge status={scan.status} />
              {scan.status === 'Completed' && (
                <button
                  onClick={handleRerun}
                  className="inline-flex items-center gap-2 px-3 py-1.5 bg-muted text-foreground rounded-lg text-sm font-medium hover:bg-muted/80 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Re-run
                </button>
              )}
              {(scan.status === 'Running' || scan.status === 'Queued') && (
                <button
                  onClick={() => setShowCancelConfirm(true)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 bg-destructive/10 text-destructive rounded-lg text-sm font-medium hover:bg-destructive/20 transition-colors"
                >
                  <X className="w-4 h-4" />
                  Cancel
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-card border border-border rounded-lg p-6">
            <p className="text-sm text-muted-foreground mb-2">Risk Score</p>
            <p
              className={`text-3xl font-bold ${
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
            </p>
          </div>
          <div className="bg-card border border-border rounded-lg p-6">
            <p className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Started
            </p>
            <p className="text-foreground font-bold">
              {scan.started_at ? new Date(scan.started_at).toLocaleDateString() : '-'}
            </p>
            <p className="text-xs text-muted-foreground">
              {scan.started_at ? new Date(scan.started_at).toLocaleTimeString() : ''}
            </p>
          </div>
          <div className="bg-card border border-border rounded-lg p-6">
            <p className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Duration
            </p>
            <p className="text-foreground font-bold">{formatDuration(scan.duration_seconds)}</p>
          </div>
          <div className="bg-card border border-border rounded-lg p-6">
            <p className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              Findings
            </p>
            <p className="text-foreground font-bold">{summary?.total_findings ?? findings.length}</p>
          </div>
        </div>

        {(scan.status === 'Queued' || scan.status === 'Running') && (
          <div className="mb-8 bg-card border border-border rounded-lg p-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-muted-foreground">Scan in progress…</p>
              <p className="text-sm font-bold text-foreground">{scan.progress}%</p>
            </div>
            <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-500"
                style={{ width: `${scan.progress}%` }}
              />
            </div>
          </div>
        )}

        {scan.error_message && (
          <div className="mb-8 px-4 py-3 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">
            {scan.error_message}
          </div>
        )}

        {/* Severity Summary */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          {(['Critical', 'High', 'Medium', 'Low', 'Informational'] as const).map((severity) => (
            <div key={severity} className="bg-card border border-border rounded-lg p-4">
              <p className="text-sm text-muted-foreground mb-2">{severity}</p>
              <p className="text-2xl font-bold text-foreground">{severityStats[severity]}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="bg-card border border-border rounded-lg">
          <div className="border-b border-border flex">
            {[
              { id: 'overview' as const, label: 'Overview' },
              { id: 'findings' as const, label: 'Findings' },
              { id: 'owasp' as const, label: 'OWASP Mapping' },
              { id: 'logs' as const, label: 'Logs' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-4 font-medium transition-colors border-b-2 ${
                  activeTab === tab.id
                    ? 'text-primary border-primary'
                    : 'text-muted-foreground border-transparent hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Scan Type</p>
                    <p className="text-foreground font-bold">{scan.scan_type}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Target URL</p>
                    <p className="text-foreground font-bold break-all">{scan.target_url}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Status</p>
                    <StatusBadge status={scan.status} />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Progress</p>
                    <p className="text-foreground font-bold">{scan.progress}%</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Tools Used</p>
                    <p className="text-foreground font-bold">ZAP, Trivy, Semgrep</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-border">
                  <p className="text-sm text-muted-foreground mb-4">Scan Summary</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-2xl font-bold text-foreground">{summary?.total_findings ?? findings.length}</p>
                      <p className="text-xs text-muted-foreground">Total Findings</p>
                    </div>
                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-2xl font-bold text-foreground">{scan.risk_score}</p>
                      <p className="text-xs text-muted-foreground">Risk Score</p>
                    </div>
                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-2xl font-bold text-foreground">
                        {scan.status === 'Completed' ? '100' : scan.progress}
                      </p>
                      <p className="text-xs text-muted-foreground">% Complete</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Findings Tab */}
            {activeTab === 'findings' && (
              <div>
                {findings.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="px-4 py-3 text-left text-muted-foreground font-semibold">Title</th>
                          <th className="px-4 py-3 text-left text-muted-foreground font-semibold">Severity</th>
                          <th className="px-4 py-3 text-left text-muted-foreground font-semibold">OWASP</th>
                          <th className="px-4 py-3 text-right text-muted-foreground font-semibold">Confidence</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {findings.map((finding) => (
                          <tr key={finding.id} className="hover:bg-muted/50 transition-colors">
                            <td className="px-4 py-3">
                              <Link href="/findings" className="text-primary hover:text-primary/80 font-medium">
                                {finding.title}
                              </Link>
                            </td>
                            <td className="px-4 py-3">
                              <SeverityBadge severity={finding.severity} />
                            </td>
                            <td className="px-4 py-3 text-muted-foreground text-xs">{finding.owasp_category}</td>
                            <td className="px-4 py-3 text-right font-bold">{finding.confidence}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No findings for this scan</p>
                  </div>
                )}
              </div>
            )}

            {/* OWASP Tab */}
            {activeTab === 'owasp' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {categories.map((category) => (
                  <div key={category.id} className="p-4 border border-border rounded-lg">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-bold text-foreground">{category.code}</p>
                        <p className="text-sm text-muted-foreground">{category.name}</p>
                      </div>
                      {category.coverage_status === 'Covered' && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      {findingsByCategory(category.code).length} findings
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Logs Tab */}
            {activeTab === 'logs' && (
              <div className="bg-black rounded font-mono text-xs p-4 max-h-96 overflow-y-auto">
                {logs.length > 0 ? (
                  <div className="text-green-500 space-y-1">
                    {logs.map((log, idx) => (
                      <p key={idx}>
                        [{log.timestamp}] {log.level.toUpperCase()}: {log.message}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">No logs available yet</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={showCancelConfirm}
        title="Cancel scan"
        description="This will stop the running scan. Any findings gathered so far will be preserved."
        confirmLabel="Cancel Scan"
        destructive
        isLoading={isCancelling}
        onConfirm={handleCancel}
        onCancel={() => setShowCancelConfirm(false)}
      />
    </DashboardLayout>
  )
}
