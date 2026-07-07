'use client'

import DashboardLayout from '@/app/dashboard-layout'
import { SeverityBadge } from '@/components/ui/badge-severity'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorState } from '@/components/common/error-state'
import { Pagination } from '@/components/common/pagination'
import { useToast } from '@/components/ui/toast'
import { useFindings } from '@/hooks/use-findings'
import * as findingsApi from '@/lib/api/findings'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { ChevronRight, AlertCircle, CheckCircle, ShieldAlert } from 'lucide-react'
import type { ApiError, FindingSeverity, FindingStatus } from '@/lib/api/types'

const SEVERITIES: FindingSeverity[] = ['Critical', 'High', 'Medium', 'Low', 'Informational']
const STATUSES: FindingStatus[] = ['Open', 'In Review', 'Fixed', 'Accepted Risk', 'False Positive']

export default function FindingsPage() {
  return (
    <Suspense fallback={null}>
      <FindingsPageInner />
    </Suspense>
  )
}

function FindingsPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const severityFilter = (searchParams.get('severity') as FindingSeverity | null) ?? null
  const owaspCategory = searchParams.get('owasp_category') ?? undefined
  const page = Number(searchParams.get('page') ?? '1') || 1
  const { toast } = useToast()

  const {
    findings,
    total,
    pages,
    pageSize,
    isLoading,
    error,
    refetch,
    updateFinding,
    markFixed,
    markFalsePositive,
    acceptRisk,
  } = useFindings({ severity: severityFilter ?? undefined, owasp_category: owaspCategory, page })

  // Severity button counts must reflect the true total per severity, not
  // just what's on the current page -- fetched via page_size:1 requests
  // (cheap: we only read `.total` from the paginated envelope, not items).
  const [severityCounts, setSeverityCounts] = useState<Record<FindingSeverity, number> | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all(
      SEVERITIES.map((s) =>
        findingsApi.listFindings({ severity: s, owasp_category: owaspCategory, page_size: 1 }).then((res) => res.total),
      ),
    ).then((counts) => {
      if (cancelled) return
      setSeverityCounts(Object.fromEntries(SEVERITIES.map((s, i) => [s, counts[i]])) as Record<FindingSeverity, number>)
    })
    return () => {
      cancelled = true
    }
  }, [owaspCategory])

  const [selectedFinding, setSelectedFinding] = useState<string | null>(null)
  const [notes, setNotes] = useState('')
  const [isSavingNotes, setIsSavingNotes] = useState(false)
  const [falsePositiveReason, setFalsePositiveReason] = useState<string | null>(null)

  const selectedFindingData = findings.find((f) => f.id === selectedFinding)

  useEffect(() => {
    setNotes(selectedFindingData?.developer_notes ?? '')
  }, [selectedFindingData?.id])

  const setSeverityFilter = (severity: FindingSeverity | null) => {
    const params = new URLSearchParams(searchParams.toString())
    if (severity) params.set('severity', severity)
    else params.delete('severity')
    params.delete('page')
    router.replace(`/findings?${params.toString()}`)
  }

  const setPage = (nextPage: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(nextPage))
    router.replace(`/findings?${params.toString()}`)
  }

  useEffect(() => {
    if (!isLoading && pages >= 1 && page > pages) setPage(pages)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, pages, page])

  const handleStatusChange = async (status: FindingStatus) => {
    if (!selectedFindingData) return
    try {
      await updateFinding(selectedFindingData.id, { status })
      toast('Finding status updated')
    } catch (err) {
      toast((err as ApiError).detail ?? 'Failed to update status', 'error')
    }
  }

  const handleSaveNotes = async () => {
    if (!selectedFindingData) return
    setIsSavingNotes(true)
    try {
      await updateFinding(selectedFindingData.id, { developer_notes: notes })
      toast('Notes saved')
    } catch (err) {
      toast((err as ApiError).detail ?? 'Failed to save notes', 'error')
    } finally {
      setIsSavingNotes(false)
    }
  }

  const handleMarkFixed = async () => {
    if (!selectedFindingData) return
    try {
      await markFixed(selectedFindingData.id)
      toast('Finding marked as fixed')
    } catch (err) {
      toast((err as ApiError).detail ?? 'Failed to mark as fixed', 'error')
    }
  }

  const handleFalsePositive = async () => {
    if (!selectedFindingData || !falsePositiveReason) return
    try {
      await markFalsePositive(selectedFindingData.id, falsePositiveReason)
      toast('Finding marked as false positive')
      setFalsePositiveReason(null)
    } catch (err) {
      toast((err as ApiError).detail ?? 'Failed to mark as false positive', 'error')
    }
  }

  const handleAcceptRisk = async () => {
    if (!selectedFindingData) return
    try {
      await acceptRisk(selectedFindingData.id)
      toast('Risk accepted')
    } catch (err) {
      toast((err as ApiError).detail ?? 'Failed to accept risk', 'error')
    }
  }

  return (
    <DashboardLayout>
      <div className="flex-1 p-8 flex gap-8">
        {/* Main list */}
        <div className="flex-1">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">Findings</h1>
            <p className="text-muted-foreground">Review all discovered security findings across scans</p>
          </div>

          {/* Severity Filter */}
          <div className="flex gap-2 mb-6 flex-wrap">
            <button
              onClick={() => setSeverityFilter(null)}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                severityFilter === null
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card border border-border text-foreground hover:border-primary/50'
              }`}
            >
              All ({severityCounts ? Object.values(severityCounts).reduce((a, b) => a + b, 0) : '…'})
            </button>
            {SEVERITIES.map((severity) => {
              const count = severityCounts?.[severity] ?? '…'
              return (
                <button
                  key={severity}
                  onClick={() => setSeverityFilter(severity)}
                  className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                    severityFilter === severity
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-card border border-border text-foreground hover:border-primary/50'
                  }`}
                >
                  {severity} ({count})
                </button>
              )
            })}
          </div>

          {error ? (
            <ErrorState message={error.detail} onRetry={refetch} />
          ) : isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
          ) : findings.length > 0 ? (
            <div className="space-y-2 max-h-[calc(100vh-300px)] overflow-y-auto">
              {findings.map((finding) => (
                <button
                  key={finding.id}
                  onClick={() => setSelectedFinding(finding.id)}
                  className={`w-full text-left p-4 border rounded-lg transition-all ${
                    selectedFinding === finding.id
                      ? 'bg-primary/10 border-primary'
                      : 'bg-card border-border hover:border-primary/50'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-bold text-foreground flex-1">{finding.title}</h3>
                    <SeverityBadge severity={finding.severity} />
                  </div>
                  <p className="text-xs text-muted-foreground mb-2 line-clamp-1">{finding.affected_url}</p>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{finding.owasp_category}</span>
                    <span className="flex items-center gap-1">
                      {finding.status === 'Fixed' && <CheckCircle className="w-3 h-3 text-emerald-500" />}
                      {finding.status === 'Open' && <AlertCircle className="w-3 h-3 text-red-500" />}
                      {finding.status}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState title="No findings found" icon={ShieldAlert} />
          )}

          {!error && !isLoading && (
            <Pagination page={page} pages={pages} total={total} pageSize={pageSize} onPageChange={setPage} />
          )}
        </div>

        {/* Detail Panel */}
        {selectedFindingData ? (
          <div className="w-96 bg-card border border-border rounded-lg p-6 sticky top-8 h-fit max-h-[calc(100vh-100px)] overflow-y-auto">
            <div className="mb-6">
              <div className="flex items-start justify-between mb-4">
                <h2 className="text-xl font-bold text-foreground flex-1">{selectedFindingData.title}</h2>
                <button onClick={() => setSelectedFinding(null)} className="text-muted-foreground hover:text-foreground">
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-col gap-2">
                <SeverityBadge severity={selectedFindingData.severity} />
                <div className="text-xs text-muted-foreground">
                  <p className="font-bold text-foreground">{selectedFindingData.owasp_category}</p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              {/* Status */}
              <div>
                <p className="text-xs font-bold text-muted-foreground mb-2 uppercase">Status</p>
                <select
                  value={selectedFindingData.status}
                  onChange={(e) => handleStatusChange(e.target.value as FindingStatus)}
                  className="w-full px-3 py-2 bg-input border border-border rounded text-foreground text-sm"
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              {/* Quick actions */}
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleMarkFixed}
                  className="px-3 py-1.5 bg-emerald-500/10 text-emerald-500 rounded text-xs font-medium hover:bg-emerald-500/20 transition-colors"
                >
                  Mark Fixed
                </button>
                <button
                  onClick={() => setFalsePositiveReason('')}
                  className="px-3 py-1.5 bg-muted text-foreground rounded text-xs font-medium hover:bg-muted/80 transition-colors"
                >
                  False Positive
                </button>
                <button
                  onClick={handleAcceptRisk}
                  className="px-3 py-1.5 bg-amber-500/10 text-amber-600 rounded text-xs font-medium hover:bg-amber-500/20 transition-colors"
                >
                  Accept Risk
                </button>
              </div>

              {falsePositiveReason !== null && (
                <div className="p-3 bg-muted rounded-lg space-y-2">
                  <p className="text-xs font-bold text-muted-foreground uppercase">Reason for false positive</p>
                  <textarea
                    value={falsePositiveReason}
                    onChange={(e) => setFalsePositiveReason(e.target.value)}
                    rows={2}
                    className="w-full px-3 py-2 bg-input border border-border rounded text-foreground text-sm"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setFalsePositiveReason(null)}
                      className="px-3 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleFalsePositive}
                      disabled={!falsePositiveReason}
                      className="px-3 py-1 bg-primary text-primary-foreground rounded text-xs font-medium disabled:opacity-50"
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              )}

              {/* Description */}
              <div>
                <p className="text-xs font-bold text-muted-foreground mb-2 uppercase">Description</p>
                <p className="text-sm text-foreground">{selectedFindingData.description}</p>
              </div>

              {/* Evidence */}
              {selectedFindingData.evidence && (
                <div>
                  <p className="text-xs font-bold text-muted-foreground mb-2 uppercase">Evidence</p>
                  <div className="bg-black/50 rounded p-2 text-xs text-green-500 font-mono max-h-24 overflow-y-auto">
                    {selectedFindingData.evidence}
                  </div>
                </div>
              )}

              {/* Affected URL */}
              <div>
                <p className="text-xs font-bold text-muted-foreground mb-2 uppercase">Affected URL</p>
                <p className="text-sm text-foreground break-all font-mono bg-muted p-2 rounded">
                  {selectedFindingData.affected_url}
                </p>
              </div>

              {/* Impact */}
              {selectedFindingData.impact && (
                <div>
                  <p className="text-xs font-bold text-muted-foreground mb-2 uppercase">Impact</p>
                  <p className="text-sm text-foreground">{selectedFindingData.impact}</p>
                </div>
              )}

              {/* Recommended Fix */}
              {selectedFindingData.recommendation && (
                <div>
                  <p className="text-xs font-bold text-muted-foreground mb-2 uppercase">Recommended Fix</p>
                  <p className="text-sm text-foreground">{selectedFindingData.recommendation}</p>
                </div>
              )}

              {/* Notes */}
              <div>
                <p className="text-xs font-bold text-muted-foreground mb-2 uppercase">Developer Notes</p>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  onBlur={handleSaveNotes}
                  placeholder="Add notes about this finding..."
                  className="w-full px-3 py-2 bg-input border border-border rounded text-foreground text-sm"
                  rows={3}
                  disabled={isSavingNotes}
                />
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="text-muted-foreground mb-1">First Seen</p>
                  <p className="text-foreground">{new Date(selectedFindingData.first_seen).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-muted-foreground mb-1">Last Seen</p>
                  <p className="text-foreground">{new Date(selectedFindingData.last_seen).toLocaleDateString()}</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="w-96 bg-card border border-border rounded-lg p-6 sticky top-8 h-fit flex items-center justify-center text-center">
            <p className="text-muted-foreground">Select a finding to view details</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
