'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import DashboardLayout from '@/app/dashboard-layout'
import { EnvironmentBadge } from '@/components/ui/badge-environment'
import { useProjects } from '@/hooks/use-projects'
import { useScans } from '@/hooks/use-scans'
import { useToast } from '@/components/ui/toast'
import { ChevronRight, ChevronLeft, AlertCircle, Loader2 } from 'lucide-react'
import { Suspense, useState } from 'react'
import type { ApiError, AuthenticationConfig, ScanType } from '@/lib/api/types'

const SCAN_TYPES: { id: ScanType; label: string; description: string }[] = [
  { id: 'Passive Baseline Scan', label: 'Passive Baseline Scan', description: 'Non-intrusive reconnaissance and analysis' },
  { id: 'Authenticated Scan', label: 'Authenticated Scan', description: 'Test with user credentials' },
  { id: 'API Scan', label: 'API Scan', description: 'Specialized API security testing' },
  { id: 'Full Local/Staging Scan', label: 'Full Assessment', description: 'Comprehensive security testing' },
]

const OWASP_CATEGORIES = [
  { id: 'A01', name: 'A01:2021 - Broken Access Control' },
  { id: 'A02', name: 'A02:2021 - Cryptographic Failures' },
  { id: 'A03', name: 'A03:2021 - Injection' },
  { id: 'A04', name: 'A04:2021 - Insecure Design' },
  { id: 'A05', name: 'A05:2021 - Security Misconfiguration' },
  { id: 'A06', name: 'A06:2021 - Vulnerable Components' },
  { id: 'A07', name: 'A07:2021 - Authentication Failures' },
  { id: 'A08', name: 'A08:2021 - Software Data Integrity Failures' },
  { id: 'A09', name: 'A09:2021 - Logging and Monitoring Failures' },
  { id: 'A10', name: 'A10:2021 - SSRF' },
]

export default function NewScanPage() {
  return (
    <Suspense fallback={null}>
      <NewScanPageInner />
    </Suspense>
  )
}

function NewScanPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const preselectedProjectId = searchParams.get('projectId')
  const { toast } = useToast()

  const { projects, isLoading: projectsLoading } = useProjects()
  const { createScan } = useScans()

  const [step, setStep] = useState(1)
  const [selectedProject, setSelectedProject] = useState<string | null>(preselectedProjectId)
  const [selectedScanType, setSelectedScanType] = useState<ScanType | null>(null)
  const [selectedOwasp, setSelectedOwasp] = useState<string[]>(OWASP_CATEGORIES.map((c) => c.id))
  const [loginUrl, setLoginUrl] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [sessionCookie, setSessionCookie] = useState('')
  const [notes, setNotes] = useState('')
  const [confirmScope, setConfirmScope] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [fieldError, setFieldError] = useState<string | null>(null)

  const selectedProjectData = projects.find((p) => p.id === selectedProject)

  const canProceed = {
    1: selectedProject !== null,
    2: selectedScanType !== null,
    3: selectedOwasp.length > 0,
    4: true,
    5: confirmScope,
  }

  const handleOwasp = (id: string) => {
    setSelectedOwasp((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const handleStart = async () => {
    if (!selectedProject || !selectedScanType) return
    setSubmitError(null)
    setFieldError(null)
    setIsSubmitting(true)

    const authentication_config: AuthenticationConfig | null =
      selectedScanType !== 'Passive Baseline Scan'
        ? {
            login_url: loginUrl || undefined,
            test_username: username || undefined,
            test_password: password || undefined,
            session_cookie: sessionCookie || undefined,
            notes: notes || undefined,
          }
        : null

    try {
      const result = await createScan({
        project_id: selectedProject,
        scan_type: selectedScanType,
        selected_owasp_categories: selectedOwasp,
        authentication_config,
        safety_confirmed: confirmScope,
      })
      toast('Scan started')
      router.push(`/scans/${result.id}`)
    } catch (err) {
      const apiError = err as ApiError
      setSubmitError(apiError.detail ?? 'Failed to start scan')
      if (apiError.field) setFieldError(apiError.detail)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <DashboardLayout>
      <div className="flex-1 p-8">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">New Security Scan</h1>
            <p className="text-muted-foreground">Step {step} of 5</p>
          </div>

          {/* Progress bar */}
          <div className="mb-8 flex gap-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <div key={s} className={`flex-1 h-1 rounded-full ${s <= step ? 'bg-primary' : 'bg-muted'} transition-colors`} />
            ))}
          </div>

          {(submitError || fieldError) && (
            <div className="mb-6 px-4 py-3 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">
              {submitError}
            </div>
          )}

          {/* Step 1: Select Project */}
          {step === 1 && (
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-4">Select Project</h2>
              {projectsLoading ? (
                <p className="text-sm text-muted-foreground">Loading projects…</p>
              ) : projects.length === 0 ? (
                <p className="text-sm text-muted-foreground">No projects available. Create a project first.</p>
              ) : (
                <div className="space-y-3">
                  {projects.map((project) => (
                    <button
                      key={project.id}
                      onClick={() => setSelectedProject(project.id)}
                      className={`w-full p-4 border rounded-lg text-left transition-all ${
                        selectedProject === project.id
                          ? 'bg-primary/10 border-primary'
                          : 'bg-card border-border hover:border-primary/50'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-bold text-foreground mb-1">{project.name}</h3>
                          <p className="text-sm text-muted-foreground mb-2">{project.target_url}</p>
                          <div className="flex items-center gap-2">
                            <EnvironmentBadge environment={project.environment} />
                          </div>
                        </div>
                        <div
                          className={`w-5 h-5 rounded border-2 ${
                            selectedProject === project.id ? 'bg-primary border-primary' : 'border-border'
                          }`}
                        />
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {selectedProjectData && (
                <div className="mt-6 p-4 bg-primary/10 border border-primary/20 rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    <span className="font-semibold text-primary">Scope Notice:</span> You are about to test{' '}
                    <strong>{selectedProjectData.target_url}</strong> in the{' '}
                    <strong>{selectedProjectData.environment}</strong> environment. Ensure you have proper authorization.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Select Scan Type */}
          {step === 2 && (
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-4">Choose Scan Type</h2>
              <div className="grid grid-cols-2 gap-4">
                {SCAN_TYPES.map((scanType) => (
                  <button
                    key={scanType.id}
                    onClick={() => setSelectedScanType(scanType.id)}
                    className={`p-4 border rounded-lg text-left transition-all ${
                      selectedScanType === scanType.id
                        ? 'bg-primary/10 border-primary'
                        : 'bg-card border-border hover:border-primary/50'
                    }`}
                  >
                    <h3 className="font-bold text-foreground mb-1">{scanType.label}</h3>
                    <p className="text-xs text-muted-foreground">{scanType.description}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: OWASP Categories */}
          {step === 3 && (
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-4">OWASP Testing Categories</h2>
              <p className="text-muted-foreground mb-4">Select which OWASP categories to test</p>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {OWASP_CATEGORIES.map((cat) => (
                  <label
                    key={cat.id}
                    className="flex items-center gap-3 p-3 bg-card border border-border rounded-lg hover:border-primary/50 cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedOwasp.includes(cat.id)}
                      onChange={() => handleOwasp(cat.id)}
                      className="w-4 h-4 rounded border-border"
                    />
                    <span className="text-sm text-foreground">{cat.name}</span>
                  </label>
                ))}
              </div>
              <div className="mt-4 text-sm text-muted-foreground">{selectedOwasp.length} categories selected</div>
            </div>
          )}

          {/* Step 4: Authentication */}
          {step === 4 && (
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-4">Authentication (Optional)</h2>
              <p className="text-muted-foreground mb-4">
                {selectedScanType === 'Passive Baseline Scan'
                  ? 'Passive scans do not require authentication.'
                  : 'Provide authentication credentials if the scan type requires it.'}
              </p>

              {selectedScanType !== 'Passive Baseline Scan' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Login URL (optional)</label>
                    <input
                      type="url"
                      value={loginUrl}
                      onChange={(e) => setLoginUrl(e.target.value)}
                      placeholder="https://app.example.com/login"
                      className="w-full px-4 py-2 bg-card border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">Username</label>
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="user@example.com"
                        className="w-full px-4 py-2 bg-card border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">Password</label>
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-4 py-2 bg-card border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Session Cookie (optional)</label>
                    <textarea
                      value={sessionCookie}
                      onChange={(e) => setSessionCookie(e.target.value)}
                      placeholder="session=abc123; path=/; secure"
                      rows={3}
                      className="w-full px-4 py-2 bg-card border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Notes</label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Any additional information about the authentication..."
                      rows={3}
                      className="w-full px-4 py-2 bg-card border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 5: Review & Start */}
          {step === 5 && (
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-4">Review & Start Scan</h2>

              <div className="space-y-4">
                <div className="p-4 bg-card border border-border rounded-lg">
                  <p className="text-sm text-muted-foreground mb-2">Project</p>
                  <p className="text-foreground font-bold">{selectedProjectData?.name}</p>
                  <p className="text-sm text-muted-foreground">{selectedProjectData?.target_url}</p>
                </div>

                <div className="p-4 bg-card border border-border rounded-lg">
                  <p className="text-sm text-muted-foreground mb-2">Scan Type</p>
                  <p className="text-foreground font-bold">{selectedScanType}</p>
                </div>

                <div className="p-4 bg-card border border-border rounded-lg">
                  <p className="text-sm text-muted-foreground mb-2">OWASP Categories ({selectedOwasp.length})</p>
                  <div className="flex flex-wrap gap-2">
                    {OWASP_CATEGORIES.filter((c) => selectedOwasp.includes(c.id)).map((c) => (
                      <span key={c.id} className="px-2 py-1 bg-primary/10 text-primary text-xs rounded">
                        {c.id}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg flex gap-3">
                  <AlertCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-primary mb-1">Scope Confirmation Required</p>
                    <label className="flex items-center gap-2 text-sm text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={confirmScope}
                        onChange={(e) => setConfirmScope(e.target.checked)}
                        className="w-4 h-4 rounded"
                      />
                      <span>
                        I confirm that I have proper authorization to perform security testing on{' '}
                        <strong>{selectedProjectData?.target_url}</strong>
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="mt-8 flex items-center justify-between">
            <button
              onClick={() => setStep(Math.max(1, step - 1))}
              disabled={step === 1}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                step === 1 ? 'text-muted-foreground cursor-not-allowed' : 'text-foreground border border-border hover:bg-muted'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>

            {step < 5 ? (
              <button
                onClick={() => setStep(step + 1)}
                disabled={!canProceed[step as keyof typeof canProceed]}
                className={`flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-colors ${
                  canProceed[step as keyof typeof canProceed]
                    ? 'bg-primary text-primary-foreground hover:opacity-90'
                    : 'bg-muted text-muted-foreground cursor-not-allowed'
                }`}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleStart}
                disabled={!canProceed[5] || isSubmitting}
                className={`flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-colors ${
                  canProceed[5] ? 'bg-primary text-primary-foreground hover:opacity-90' : 'bg-muted text-muted-foreground cursor-not-allowed'
                }`}
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSubmitting ? 'Starting…' : 'Start Scan'}
              </button>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
