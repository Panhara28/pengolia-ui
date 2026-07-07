'use client'

import DashboardLayout from '@/app/dashboard-layout'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/common/error-state'
import { useOwasp } from '@/hooks/use-owasp'
import { Eye, BarChart3, CheckCircle2, AlertCircle } from 'lucide-react'
import Link from 'next/link'

const TOOL_HINTS: Record<string, string[]> = {
  A01: ['OWASP ZAP', 'Burp Suite'],
  A02: ['Trivy', 'Gitleaks'],
  A03: ['Semgrep', 'OWASP ZAP'],
  A06: ['Trivy', 'Dependency-Check'],
}

export default function OWASPPage() {
  const { categories, coverage, isLoading, error, refetch } = useOwasp()

  const coverageByCode = new Map(coverage.map((c) => [c.code, c]))
  const totalCovered = coverage.filter((c) => c.coverage_status === 'Covered').length
  const coveragePercentage = coverage.length > 0 ? Math.round((totalCovered / coverage.length) * 100) : 0

  return (
    <DashboardLayout>
      <div className="flex-1 p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">OWASP Top 10 2021</h1>
          <p className="text-muted-foreground">
            Open Worldwide Application Security Project Top 10 vulnerabilities
          </p>
        </div>

        {error ? (
          <ErrorState message={error.detail} onRetry={refetch} />
        ) : isLoading ? (
          <div className="space-y-6">
            <Skeleton className="h-32" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-64" />
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Coverage Overview */}
            <div className="bg-card border border-border rounded-lg p-6 mb-8">
              <div className="flex items-start justify-between mb-4">
                <h2 className="text-xl font-bold text-foreground">Coverage Overview</h2>
                <div className="text-right">
                  <p className="text-4xl font-bold text-primary">{coveragePercentage}%</p>
                  <p className="text-sm text-muted-foreground">Testing coverage</p>
                </div>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-primary transition-all" style={{ width: `${coveragePercentage}%` }} />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-emerald-500">
                    {coverage.filter((c) => c.coverage_status === 'Covered').length}
                  </p>
                  <p className="text-xs text-muted-foreground">Covered</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-amber-500">
                    {coverage.filter((c) => c.coverage_status === 'Partial').length}
                  </p>
                  <p className="text-xs text-muted-foreground">Partial</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-slate-500">
                    {coverage.filter((c) => c.coverage_status === 'Not Covered').length}
                  </p>
                  <p className="text-xs text-muted-foreground">Not Tested</p>
                </div>
              </div>
            </div>

            {/* Categories Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {categories.map((category) => {
                const cov = coverageByCode.get(category.code)
                return (
                  <div
                    key={category.id}
                    className="bg-card border border-border rounded-lg p-6 hover:border-primary/50 transition-colors"
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-foreground mb-1">{category.code}</h3>
                        <h4 className="text-sm font-semibold text-foreground">{category.name}</h4>
                      </div>
                      {category.coverage_status === 'Covered' && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                      )}
                      {category.coverage_status === 'Partial' && (
                        <AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0" />
                      )}
                    </div>

                    {/* Description */}
                    {category.description && <p className="text-sm text-muted-foreground mb-4">{category.description}</p>}

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-3 py-3 border-y border-border mb-4">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-foreground">{cov?.finding_count ?? 0}</p>
                        <p className="text-xs text-muted-foreground">Findings</p>
                      </div>
                      <div className="text-center">
                        <p
                          className={`text-lg font-bold ${
                            category.coverage_status === 'Covered'
                              ? 'text-emerald-500'
                              : category.coverage_status === 'Partial'
                                ? 'text-amber-500'
                                : 'text-slate-500'
                          }`}
                        >
                          {category.coverage_status}
                        </p>
                        <p className="text-xs text-muted-foreground">Status</p>
                      </div>
                    </div>

                    {/* Recommended Tools */}
                    <div className="mb-4">
                      <p className="text-xs font-bold text-muted-foreground mb-2 uppercase">Recommended Tools</p>
                      <div className="flex flex-wrap gap-2">
                        {(TOOL_HINTS[category.code] ?? ['Multiple tools']).map((tool) => (
                          <span key={tool} className="px-2 py-1 bg-muted text-xs rounded">
                            {tool}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Actions */}
                    <Link
                      href={`/findings?owasp_category=${category.code}`}
                      className="inline-flex items-center gap-2 px-3 py-2 bg-muted text-foreground text-sm font-medium rounded hover:bg-muted/80 transition-colors w-full justify-center"
                    >
                      <Eye className="w-4 h-4" />
                      View Findings
                    </Link>
                  </div>
                )
              })}
            </div>
          </>
        )}

        {/* Education Section */}
        <div className="mt-8 bg-card border border-border rounded-lg p-6">
          <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            About OWASP Top 10
          </h2>
          <p className="text-sm text-muted-foreground mb-4">
            The OWASP Top 10 is a standard awareness document for developers and web application security.
            It represents a broad consensus about the most critical security risks to web applications.
          </p>
          <div className="bg-muted/50 p-4 rounded border border-border text-sm text-muted-foreground">
            <p className="font-bold text-foreground mb-2">Note on Automation</p>
            <p>
              While automated security tools can test for many OWASP Top 10 vulnerabilities, some require manual
              testing and security expertise. Always combine automated scanning with manual penetration testing
              for comprehensive coverage.
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
