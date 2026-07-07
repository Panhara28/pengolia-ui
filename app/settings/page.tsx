'use client'

import DashboardLayout from '@/app/dashboard-layout'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/common/error-state'
import { useToast } from '@/components/ui/toast'
import { useAuth } from '@/hooks/use-auth'
import { useSettings } from '@/hooks/use-settings'
import { useUsers } from '@/hooks/use-users'
import { AlertCircle, Save, X, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ApiError, ScanDefaultSettings, SecurityScopeSettings, User, UserRole } from '@/lib/api/types'

const ROLES: UserRole[] = ['Admin', 'Security Engineer', 'Developer', 'Viewer']

interface ModalState {
  type: 'add' | 'edit' | null
  member: User | null
}

export default function SettingsPage() {
  const { securityScope, scanDefaults, isLoading, error, refetch, saveSecurityScope, saveScanDefaults } =
    useSettings()
  const { users, isLoading: usersLoading, error: usersError, refetch: refetchUsers, createUser, updateUser } =
    useUsers()
  const { user: currentUser } = useAuth()
  const { toast } = useToast()

  const [scopeForm, setScopeForm] = useState<SecurityScopeSettings | null>(null)
  const [defaultsForm, setDefaultsForm] = useState<ScanDefaultSettings | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (securityScope) setScopeForm(securityScope)
  }, [securityScope])

  useEffect(() => {
    if (scanDefaults) setDefaultsForm(scanDefaults)
  }, [scanDefaults])

  const [modalState, setModalState] = useState<ModalState>({ type: null, member: null })
  const [formData, setFormData] = useState({
    email: '',
    full_name: '',
    password: '',
    role: 'Developer' as UserRole,
    is_active: true,
  })
  const [isSavingMember, setIsSavingMember] = useState(false)
  const [memberError, setMemberError] = useState<string | null>(null)

  const handleSave = async () => {
    if (!scopeForm || !defaultsForm) return
    setIsSaving(true)
    try {
      await Promise.all([saveSecurityScope(scopeForm), saveScanDefaults(defaultsForm)])
      toast('Settings saved successfully')
    } catch (err) {
      toast((err as ApiError).detail ?? 'Failed to save settings', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const openAddModal = () => {
    setFormData({ email: '', full_name: '', password: '', role: 'Developer', is_active: true })
    setMemberError(null)
    setModalState({ type: 'add', member: null })
  }

  const openEditModal = (member: User) => {
    setFormData({ email: member.email, full_name: member.full_name, password: '', role: member.role, is_active: member.is_active })
    setMemberError(null)
    setModalState({ type: 'edit', member })
  }

  const closeModal = () => {
    setModalState({ type: null, member: null })
  }

  const isEditingSelf = modalState.type === 'edit' && modalState.member?.id === currentUser?.id

  const handleSaveTeamMember = async () => {
    setIsSavingMember(true)
    setMemberError(null)
    try {
      if (modalState.type === 'add') {
        await createUser({
          email: formData.email,
          full_name: formData.full_name,
          password: formData.password,
          role: formData.role,
        })
        toast('Team member added')
      } else if (modalState.type === 'edit' && modalState.member) {
        await updateUser(modalState.member.id, {
          full_name: formData.full_name,
          role: isEditingSelf ? undefined : formData.role,
          is_active: isEditingSelf ? undefined : formData.is_active,
        })
        toast('Team member updated')
      }
      closeModal()
    } catch (err) {
      setMemberError((err as ApiError).detail ?? 'Failed to save team member')
    } finally {
      setIsSavingMember(false)
    }
  }

  return (
    <DashboardLayout>
      <div className="flex-1 p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Settings</h1>
          <p className="text-muted-foreground">Configure PentestFlow preferences and security scope</p>
        </div>

        <div className="max-w-3xl">
          {error ? (
            <ErrorState message={error.detail} onRetry={refetch} />
          ) : isLoading || !scopeForm || !defaultsForm ? (
            <div className="space-y-6">
              <Skeleton className="h-48" />
              <Skeleton className="h-64" />
              <Skeleton className="h-40" />
            </div>
          ) : (
            <>
              {/* General Settings */}
              <section className="bg-card border border-border rounded-lg p-6 mb-6">
                <h2 className="text-lg font-bold text-foreground mb-4">General</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-foreground mb-2">Organization Name</label>
                    <input
                      type="text"
                      defaultValue="Security Team"
                      className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-foreground mb-2">Max Scan Duration (minutes)</label>
                    <input
                      type="number"
                      value={defaultsForm.max_scan_duration_minutes}
                      onChange={(e) =>
                        setDefaultsForm({ ...defaultsForm, max_scan_duration_minutes: Number(e.target.value) })
                      }
                      className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                </div>
              </section>

              {/* Security Scope */}
              <section className="bg-card border border-border rounded-lg p-6 mb-6">
                <h2 className="text-lg font-bold text-foreground mb-4">Security Scope</h2>
                <p className="text-sm text-muted-foreground mb-6">
                  Define which targets and environments are authorized for security testing
                </p>

                <div className="space-y-4 mb-6">
                  <label className="flex items-start gap-3 p-3 bg-muted rounded-lg cursor-pointer hover:bg-muted/80 transition-colors">
                    <input
                      type="checkbox"
                      checked={scopeForm.allow_localhost_targets}
                      onChange={(e) => setScopeForm({ ...scopeForm, allow_localhost_targets: e.target.checked })}
                      className="w-4 h-4 mt-1 rounded border-border cursor-pointer"
                    />
                    <div>
                      <p className="font-bold text-foreground text-sm">Allow localhost testing</p>
                      <p className="text-xs text-muted-foreground">127.0.0.1 and localhost domains</p>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-3 bg-muted rounded-lg cursor-pointer hover:bg-muted/80 transition-colors">
                    <input
                      type="checkbox"
                      checked={scopeForm.allow_private_ip_ranges}
                      onChange={(e) => setScopeForm({ ...scopeForm, allow_private_ip_ranges: e.target.checked })}
                      className="w-4 h-4 mt-1 rounded border-border cursor-pointer"
                    />
                    <div>
                      <p className="font-bold text-foreground text-sm">Allow private IP addresses</p>
                      <p className="text-xs text-muted-foreground">192.168.x.x, 10.0.0.0/8, 172.16.0.0/12</p>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-3 bg-muted rounded-lg cursor-pointer hover:bg-muted/80 transition-colors">
                    <input
                      type="checkbox"
                      checked={scopeForm.allow_approved_staging_domains}
                      onChange={(e) =>
                        setScopeForm({ ...scopeForm, allow_approved_staging_domains: e.target.checked })
                      }
                      className="w-4 h-4 mt-1 rounded border-border cursor-pointer"
                    />
                    <div>
                      <p className="font-bold text-foreground text-sm">Allow staging environments</p>
                      <p className="text-xs text-muted-foreground">*.staging.*, *.qa.*, *.dev.*</p>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-3 bg-muted rounded-lg cursor-pointer hover:bg-muted/80 transition-colors">
                    <input
                      type="checkbox"
                      checked={scopeForm.block_public_internet_targets}
                      onChange={(e) =>
                        setScopeForm({ ...scopeForm, block_public_internet_targets: e.target.checked })
                      }
                      className="w-4 h-4 mt-1 rounded border-border cursor-pointer"
                    />
                    <div>
                      <p className="font-bold text-foreground text-sm">Block public internet access</p>
                      <p className="text-xs text-muted-foreground">Prevent scanning of public domains</p>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-3 bg-muted rounded-lg cursor-pointer hover:bg-muted/80 transition-colors">
                    <input
                      type="checkbox"
                      checked={scopeForm.require_confirmation_before_active_scans}
                      onChange={(e) =>
                        setScopeForm({ ...scopeForm, require_confirmation_before_active_scans: e.target.checked })
                      }
                      className="w-4 h-4 mt-1 rounded border-border cursor-pointer"
                    />
                    <div>
                      <p className="font-bold text-foreground text-sm">Require authorization confirmation</p>
                      <p className="text-xs text-muted-foreground">Ask for confirmation before each scan</p>
                    </div>
                  </label>
                </div>

                <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg flex gap-3 text-sm">
                  <AlertCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                  <p className="text-muted-foreground">
                    <span className="font-bold text-primary">Important:</span> Always ensure proper authorization before conducting security tests.
                    Unauthorized testing is illegal and unethical.
                  </p>
                </div>
              </section>

              {/* Scan Defaults */}
              <section className="bg-card border border-border rounded-lg p-6 mb-6">
                <h2 className="text-lg font-bold text-foreground mb-4">Scan Defaults</h2>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={defaultsForm.enable_passive_checks}
                      onChange={(e) => setDefaultsForm({ ...defaultsForm, enable_passive_checks: e.target.checked })}
                      className="w-4 h-4 rounded border-border cursor-pointer"
                    />
                    <span className="text-foreground font-medium text-sm">Run passive checks by default</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={defaultsForm.enable_dependency_checks}
                      onChange={(e) =>
                        setDefaultsForm({ ...defaultsForm, enable_dependency_checks: e.target.checked })
                      }
                      className="w-4 h-4 rounded border-border cursor-pointer"
                    />
                    <span className="text-foreground font-medium text-sm">Run dependency checks</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={defaultsForm.enable_secret_scanning}
                      onChange={(e) => setDefaultsForm({ ...defaultsForm, enable_secret_scanning: e.target.checked })}
                      className="w-4 h-4 rounded border-border cursor-pointer"
                    />
                    <span className="text-foreground font-medium text-sm">Run secret scanning</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={defaultsForm.auto_generate_report}
                      onChange={(e) => setDefaultsForm({ ...defaultsForm, auto_generate_report: e.target.checked })}
                      className="w-4 h-4 rounded border-border cursor-pointer"
                    />
                    <span className="text-foreground font-medium text-sm">Generate report after scan</span>
                  </label>
                </div>
              </section>

              {/* Report Settings */}
              <section className="bg-card border border-border rounded-lg p-6 mb-6">
                <h2 className="text-lg font-bold text-foreground mb-4">Report Settings</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-foreground mb-2">Report Format</label>
                    <select className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50">
                      <option>PDF</option>
                      <option>HTML</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      defaultChecked={true}
                      className="w-4 h-4 rounded border-border cursor-pointer"
                    />
                    <span className="text-foreground font-medium text-sm">Include OWASP mapping in reports</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      defaultChecked={true}
                      className="w-4 h-4 rounded border-border cursor-pointer"
                    />
                    <span className="text-foreground font-medium text-sm">Include remediation guidance</span>
                  </label>
                </div>
              </section>

              {/* Users & Roles */}
              <section className="bg-card border border-border rounded-lg p-6 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-lg font-bold text-foreground">Users & Roles</h2>
                    <p className="text-sm text-muted-foreground mt-1">Manage team members and their access levels</p>
                  </div>
                  <button
                    onClick={openAddModal}
                    className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium text-sm hover:opacity-90 transition-opacity"
                  >
                    <Plus className="w-4 h-4" />
                    Add Member
                  </button>
                </div>

                {usersError ? (
                  <ErrorState message={usersError.detail} onRetry={refetchUsers} />
                ) : usersLoading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-14" />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {users.map((member) => (
                      <div key={member.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                        <div>
                          <p className="font-bold text-foreground text-sm">
                            {member.full_name}
                            {member.id === currentUser?.id && (
                              <span className="ml-2 text-xs text-muted-foreground font-normal">(you)</span>
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {member.email} • {member.role} •{' '}
                            <span className={member.is_active ? 'text-emerald-500' : 'text-destructive'}>
                              {member.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </p>
                        </div>
                        <button
                          onClick={() => openEditModal(member)}
                          className="px-3 py-1 text-xs border border-border rounded hover:bg-muted/80 transition-colors text-foreground"
                        >
                          Edit
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Save Button */}
              <div className="flex justify-end gap-3">
                <button className="px-6 py-2 border border-border rounded-lg font-medium text-foreground hover:bg-muted transition-colors">
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex items-center gap-2 px-6 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  {isSaving ? 'Saving…' : 'Save Settings'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Add/Edit Team Member Modal */}
      {modalState.type && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 bg-card">
              <h2 className="text-xl font-bold text-foreground">
                {modalState.type === 'add' ? 'Add Team Member' : 'Edit Team Member'}
              </h2>
              <button
                onClick={closeModal}
                className="p-1 hover:bg-muted rounded transition-colors"
              >
                <X className="w-5 h-5 text-foreground" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {memberError && (
                <div className="px-4 py-3 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">
                  {memberError}
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-foreground mb-2">Email Address</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  disabled={modalState.type === 'edit'}
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="user@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-foreground mb-2">Full Name</label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              {modalState.type === 'add' && (
                <div>
                  <label className="block text-sm font-bold text-foreground mb-2">Password</label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    placeholder="••••••••"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-foreground mb-2">Role</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                  disabled={isEditingSelf}
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  {ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>

              {modalState.type === 'edit' && (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    disabled={isEditingSelf}
                    className="w-4 h-4 rounded border-border cursor-pointer disabled:opacity-50"
                  />
                  <span className="text-foreground font-medium">Active</span>
                </label>
              )}

              {isEditingSelf && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg flex gap-2 text-sm">
                  <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <p className="text-muted-foreground">
                    You can&apos;t change your own role or deactivate your own account.
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex gap-3 p-6 border-t border-border bg-muted/20">
              <button
                onClick={closeModal}
                className="flex-1 px-4 py-2 border border-border rounded-lg font-medium text-foreground hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveTeamMember}
                disabled={isSavingMember}
                className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
              >
                {isSavingMember ? 'Saving…' : modalState.type === 'add' ? 'Add Member' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
