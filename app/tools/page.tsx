'use client'

import DashboardLayout from '@/app/dashboard-layout'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/common/error-state'
import { useToast } from '@/components/ui/toast'
import { useTools } from '@/hooks/use-tools'
import { CheckCircle2, AlertCircle, Clock, Settings2, Loader2 } from 'lucide-react'
import { useState } from 'react'
import type { ApiError, ToolIntegration } from '@/lib/api/types'

export default function ToolsPage() {
  const { tools, isLoading, error, refetch, updateTool, testConnection } = useTools()
  const { toast } = useToast()
  const [configuring, setConfiguring] = useState<string | null>(null)
  const [testingId, setTestingId] = useState<string | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [dockerImage, setDockerImage] = useState('')
  const [timeoutSeconds, setTimeoutSeconds] = useState(0)
  const [enabled, setEnabled] = useState(false)

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Connected':
        return 'text-emerald-500'
      case 'Error':
        return 'text-red-500'
      default:
        return 'text-amber-500'
    }
  }

  const openConfigure = (tool: ToolIntegration) => {
    setConfiguring(tool.id)
    setDockerImage(tool.docker_image ?? '')
    setTimeoutSeconds(tool.timeout_seconds)
    setEnabled(tool.enabled)
  }

  const handleSave = async (id: string) => {
    setSavingId(id)
    try {
      await updateTool(id, { docker_image: dockerImage || undefined, timeout_seconds: timeoutSeconds, enabled })
      toast('Tool configuration saved')
      setConfiguring(null)
    } catch (err) {
      toast((err as ApiError).detail ?? 'Failed to save configuration', 'error')
    } finally {
      setSavingId(null)
    }
  }

  const handleTest = async (id: string) => {
    setTestingId(id)
    try {
      const result = await testConnection(id)
      toast(result.detail, result.status === 'Connected' ? 'success' : 'error')
    } catch (err) {
      toast((err as ApiError).detail ?? 'Connection test failed', 'error')
    } finally {
      setTestingId(null)
    }
  }

  return (
    <DashboardLayout>
      <div className="flex-1 p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Security Tools</h1>
          <p className="text-muted-foreground">Manage and configure security scanning tools</p>
        </div>

        {error ? (
          <ErrorState message={error.detail} onRetry={refetch} />
        ) : isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-56" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {tools.map((tool) => (
              <div key={tool.id} className="bg-card border border-border rounded-lg p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-foreground mb-1">{tool.name}</h3>
                    <p className="text-sm text-muted-foreground">{tool.purpose}</p>
                  </div>
                  <div
                    className={`p-2 rounded-full ${
                      tool.status === 'Connected'
                        ? 'bg-emerald-500/10'
                        : tool.status === 'Error'
                          ? 'bg-red-500/10'
                          : 'bg-amber-500/10'
                    }`}
                  >
                    {tool.status === 'Connected' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : (
                      <AlertCircle className={`w-5 h-5 ${getStatusColor(tool.status)}`} />
                    )}
                  </div>
                </div>

                {/* Status */}
                <div className="mb-4 p-3 bg-muted rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Status</p>
                      <p className={`text-sm font-bold ${getStatusColor(tool.status)}`}>{tool.status}</p>
                    </div>
                    {tool.version && (
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground mb-1">Version</p>
                        <p className="text-sm font-bold text-foreground">{tool.version}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Last Used */}
                {tool.last_used_at && (
                  <div className="mb-4 text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Last used: {new Date(tool.last_used_at).toLocaleDateString()}
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => (configuring === tool.id ? setConfiguring(null) : openConfigure(tool))}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-muted text-foreground text-sm font-medium rounded hover:bg-muted/80 transition-colors"
                  >
                    <Settings2 className="w-4 h-4" />
                    Configure
                  </button>
                  <button
                    onClick={() => handleTest(tool.id)}
                    disabled={testingId === tool.id}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-muted text-foreground text-sm font-medium rounded hover:bg-muted/80 transition-colors disabled:opacity-50"
                  >
                    {testingId === tool.id && <Loader2 className="w-4 h-4 animate-spin" />}
                    Test
                  </button>
                </div>

                {/* Configuration Panel */}
                {configuring === tool.id && (
                  <div className="mt-4 p-4 bg-muted rounded-lg border border-border space-y-3">
                    <h4 className="font-bold text-foreground text-sm">Configuration</h4>

                    <div>
                      <label className="block text-xs font-bold text-muted-foreground mb-1">Docker Image</label>
                      <input
                        type="text"
                        value={dockerImage}
                        onChange={(e) => setDockerImage(e.target.value)}
                        className="w-full px-3 py-2 bg-input border border-border rounded text-foreground text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-muted-foreground mb-1">Timeout (seconds)</label>
                      <input
                        type="number"
                        value={timeoutSeconds}
                        onChange={(e) => setTimeoutSeconds(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-input border border-border rounded text-foreground text-sm"
                      />
                    </div>

                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={(e) => setEnabled(e.target.checked)}
                        className="w-4 h-4 rounded border-border"
                      />
                      <span className="text-foreground">Enable this tool</span>
                    </label>

                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() => handleSave(tool.id)}
                        disabled={savingId === tool.id}
                        className="flex-1 px-3 py-2 bg-primary text-primary-foreground text-sm font-medium rounded hover:opacity-90 transition-opacity disabled:opacity-50"
                      >
                        {savingId === tool.id ? 'Saving…' : 'Save'}
                      </button>
                      <button
                        onClick={() => setConfiguring(null)}
                        className="flex-1 px-3 py-2 bg-card border border-border text-foreground text-sm font-medium rounded hover:bg-muted transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Documentation */}
        <div className="mt-12 bg-card border border-border rounded-lg p-6">
          <h2 className="text-lg font-bold text-foreground mb-4">Supported Tools</h2>
          <p className="text-sm text-muted-foreground mb-4">
            PentestFlow supports the following security scanning tools. Each tool can be independently configured and enabled/disabled.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="font-bold text-foreground text-sm mb-1">Web Application Testing</p>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• OWASP ZAP - Dynamic security testing</li>
                <li>• Burp Suite - Comprehensive web app scanning</li>
              </ul>
            </div>
            <div>
              <p className="font-bold text-foreground text-sm mb-1">Dependency Analysis</p>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• Trivy - Container & dependency scanning</li>
                <li>• Dependency-Check - OWASP vulnerability detection</li>
              </ul>
            </div>
            <div>
              <p className="font-bold text-foreground text-sm mb-1">Code Analysis</p>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• Semgrep - Static analysis for security issues</li>
                <li>• Gitleaks - Secret scanning</li>
              </ul>
            </div>
            <div>
              <p className="font-bold text-foreground text-sm mb-1">Automation</p>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• Playwright - Browser automation testing</li>
                <li>• Custom scripts - Integration support</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
