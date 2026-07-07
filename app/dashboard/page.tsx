'use client'

import DashboardLayout from '@/app/dashboard-layout'
import { KPICard } from '@/components/common/kpi-card'
import { StatusBadge } from '@/components/ui/badge-status'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/common/error-state'
import { useDashboard } from '@/hooks/use-dashboard'
import { useAuth } from '@/hooks/use-auth'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  TrendingUp,
  Eye,
  FileText,
  Shield,
} from 'lucide-react'
import Link from 'next/link'

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'informational'] as const
const SEVERITY_COLORS: Record<string, string> = {
  critical: 'bg-red-500',
  high: 'bg-orange-500',
  medium: 'bg-amber-500',
  low: 'bg-blue-500',
  informational: 'bg-slate-500',
}

export default function DashboardPage() {
  const { user } = useAuth()
  const { summary, recentScans, severityDistribution, owaspCoverage, isLoading, error, refetch } =
    useDashboard()

  const totalFindings = severityDistribution
    ? Object.values(severityDistribution).reduce((sum, n) => sum + n, 0)
    : 0

  return (
    <DashboardLayout>
      <div className="flex-1 p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Security Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back{user ? `, ${user.full_name}` : ''}. Here's your security testing overview.
          </p>
        </div>

        {error ? (
          <ErrorState message={error.detail} onRetry={refetch} />
        ) : isLoading || !summary ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        ) : (
          <>
            {/* KPI Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
              <KPICard title="Total Findings" value={summary.open_findings} icon={AlertCircle} />
              <KPICard title="Critical Issues" value={summary.critical_issues} icon={Shield} />
              <KPICard title="Total Scans" value={summary.total_scans} icon={CheckCircle2} />
              <KPICard title="Average Risk Score" value={summary.average_risk_score} icon={TrendingUp} />
              <KPICard title="Total Projects" value={summary.total_projects} icon={Clock} />
              <KPICard
                title="Last Scan Status"
                value={summary.last_scan_status ?? '—'}
                icon={AlertCircle}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Recent Scans Table */}
              <div className="lg:col-span-2">
                <div className="bg-card border border-border rounded-lg p-6">
                  <h2 className="text-xl font-bold text-foreground mb-4">Recent Scans</h2>
                  {recentScans.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-border">
                            <th className="px-4 py-3 text-left text-sm font-semibold text-muted-foreground">Scan Type</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-muted-foreground">Status</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-muted-foreground">Risk</th>
                            <th className="px-4 py-3 text-right text-sm font-semibold text-muted-foreground">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {recentScans.map((scan) => (
                            <tr key={scan.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                              <td className="px-4 py-3 text-sm text-foreground font-medium">{scan.scan_type}</td>
                              <td className="px-4 py-3">
                                <StatusBadge status={scan.status} />
                              </td>
                              <td className="px-4 py-3">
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
                              <td className="px-4 py-3 text-right">
                                <Link
                                  href={`/scans/${scan.id}`}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10 rounded transition-colors"
                                >
                                  <Eye className="w-4 h-4" />
                                  View
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground py-8 text-center">No scans yet</p>
                  )}
                  <Link
                    href="/scans"
                    className="mt-4 inline-block text-sm text-primary hover:text-primary/80 font-medium"
                  >
                    View all scans →
                  </Link>
                </div>
              </div>

              {/* Sidebar - Severity Distribution */}
              <div className="space-y-6">
                <div className="bg-card border border-border rounded-lg p-6">
                  <h3 className="font-bold text-foreground mb-4">Severity Distribution</h3>
                  <div className="space-y-3">
                    {SEVERITY_ORDER.map((severity) => {
                      const count = severityDistribution?.[severity] ?? 0
                      return (
                        <div key={severity}>
                          <div className="flex justify-between mb-1">
                            <span className="text-sm text-muted-foreground capitalize">{severity}</span>
                            <span className="text-sm font-bold text-foreground">{count}</span>
                          </div>
                          <div className="h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className={`h-full ${SEVERITY_COLORS[severity]}`}
                              style={{ width: `${totalFindings > 0 ? (count / totalFindings) * 100 : 0}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="bg-card border border-border rounded-lg p-6">
                  <h3 className="font-bold text-foreground mb-4">Quick Actions</h3>
                  <div className="space-y-2">
                    <Link
                      href="/scans/new"
                      className="block w-full px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:opacity-90 transition-opacity text-center text-sm"
                    >
                      Start New Scan
                    </Link>
                    <Link
                      href="/findings"
                      className="block w-full px-4 py-2.5 bg-muted text-foreground font-medium rounded-lg hover:bg-muted/80 transition-colors text-center text-sm"
                    >
                      Review Findings
                    </Link>
                    <Link
                      href="/reports"
                      className="block w-full px-4 py-2.5 bg-muted text-foreground font-medium rounded-lg hover:bg-muted/80 transition-colors text-center text-sm flex items-center justify-center gap-2"
                    >
                      <FileText className="w-4 h-4" />
                      View Reports
                    </Link>
                  </div>
                </div>

                {/* Safety Notice */}
                <div className="bg-primary/10 border border-primary/20 rounded-lg p-4">
                  <p className="text-xs text-muted-foreground">
                    <span className="font-semibold text-primary">⚠️ Remember:</span> Always obtain proper authorization before conducting security tests.
                  </p>
                </div>
              </div>
            </div>

            {/* OWASP Top 10 Overview */}
            <div className="mt-8">
              <div className="bg-card border border-border rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-foreground">OWASP Top 10 Coverage</h2>
                  <Link href="/owasp" className="text-sm text-primary hover:text-primary/80 font-medium">
                    View all →
                  </Link>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {owaspCoverage.map(({ code, name, coverage_status }) => (
                    <Link
                      key={code}
                      href={`/owasp?category=${code}`}
                      className={`p-3 rounded-lg border transition-colors ${
                        coverage_status === 'Covered'
                          ? 'bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/20'
                          : 'bg-muted border-border hover:bg-muted/80'
                      }`}
                    >
                      <div className="text-sm font-bold text-foreground">{code}</div>
                      <div className="text-xs text-muted-foreground line-clamp-1">{name}</div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  )
}
