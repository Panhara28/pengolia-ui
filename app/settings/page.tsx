'use client'

import DashboardLayout from '@/app/dashboard-layout'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/common/error-state'
import { useToast } from '@/components/ui/toast'
import { useSettings } from '@/hooks/use-settings'
import { AlertCircle, Save, X, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ApiError, ScanDefaultSettings, SecurityScopeSettings } from '@/lib/api/types'

interface TeamMember {
  id: string
  email: string
  role: 'Admin' | 'Security Engineer' | 'Developer' | 'Viewer'
  joinDate: string
  permissions: string[]
}

interface ModalState {
  type: 'add' | 'edit' | null
  member: TeamMember | null
}

export default function SettingsPage() {
  const { securityScope, scanDefaults, isLoading, error, refetch, saveSecurityScope, saveScanDefaults } =
    useSettings()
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
  const [formData, setFormData] = useState({ email: '', role: 'Developer' })
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([])
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([
    { id: '1', email: 'alice@example.com', role: 'Admin', joinDate: '2024-01-15', permissions: ['create_scan', 'view_reports', 'manage_team', 'delete_scan', 'edit_settings'] },
    { id: '2', email: 'bob@example.com', role: 'Security Engineer', joinDate: '2024-02-01', permissions: ['create_scan', 'view_reports', 'delete_scan'] },
    { id: '3', email: 'carol@example.com', role: 'Developer', joinDate: '2024-02-15', permissions: ['view_reports'] },
  ])

  const permissionsList = [
    { id: 'create_scan', label: 'Create Scans', description: 'Start new security scans' },
    { id: 'view_reports', label: 'View Reports', description: 'Access scan findings and reports' },
    { id: 'edit_scan', label: 'Edit Scans', description: 'Modify scan configurations' },
    { id: 'delete_scan', label: 'Delete Scans', description: 'Remove scans from history' },
    { id: 'manage_team', label: 'Manage Team', description: 'Add/remove team members' },
    { id: 'edit_settings', label: 'Edit Settings', description: 'Modify organization settings' },
    { id: 'export_data', label: 'Export Data', description: 'Export scan results and reports' },
  ]

  const rolePermissionDefaults: Record<string, string[]> = {
    'Admin': ['create_scan', 'view_reports', 'edit_scan', 'delete_scan', 'manage_team', 'edit_settings', 'export_data'],
    'Security Engineer': ['create_scan', 'view_reports', 'edit_scan', 'delete_scan', 'export_data'],
    'Developer': ['view_reports', 'export_data'],
    'Viewer': ['view_reports'],
  }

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
    setFormData({ email: '', role: 'Developer' })
    setSelectedPermissions(rolePermissionDefaults['Developer'])
    setModalState({ type: 'add', member: null })
  }

  const openEditModal = (member: TeamMember) => {
    setFormData({ email: member.email, role: member.role })
    setSelectedPermissions(member.permissions)
    setModalState({ type: 'edit', member })
  }

  const closeModal = () => {
    setModalState({ type: null, member: null })
  }

  const handleRoleChange = (newRole: string) => {
    setFormData({ ...formData, role: newRole as any })
    setSelectedPermissions(rolePermissionDefaults[newRole] || [])
  }

  const togglePermission = (permissionId: string) => {
    setSelectedPermissions(prev =>
      prev.includes(permissionId)
        ? prev.filter(p => p !== permissionId)
        : [...prev, permissionId]
    )
  }

  const handleSaveTeamMember = () => {
    if (modalState.type === 'add') {
      const newMember: TeamMember = {
        id: Date.now().toString(),
        email: formData.email,
        role: formData.role as any,
        joinDate: new Date().toISOString().split('T')[0],
        permissions: selectedPermissions,
      }
      setTeamMembers([...teamMembers, newMember])
    } else if (modalState.type === 'edit' && modalState.member) {
      setTeamMembers(
        teamMembers.map(m =>
          m.id === modalState.member?.id
            ? { ...m, email: formData.email, role: formData.role as any, permissions: selectedPermissions }
            : m
        )
      )
    }
    closeModal()
  }

  const handleDeleteTeamMember = (memberId: string) => {
    setTeamMembers(teamMembers.filter(m => m.id !== memberId))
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

                <div className="space-y-3">
                  {teamMembers.map(member => (
                    <div key={member.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div>
                        <p className="font-bold text-foreground text-sm">{member.email}</p>
                        <p className="text-xs text-muted-foreground">{member.role} • Joined {member.joinDate} • {member.permissions.length} permissions</p>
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
              {/* Email & Role */}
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
                <label className="block text-sm font-bold text-foreground mb-2">Role</label>
                <select
                  value={formData.role}
                  onChange={(e) => handleRoleChange(e.target.value)}
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="Admin">Admin</option>
                  <option value="Security Engineer">Security Engineer</option>
                  <option value="Developer">Developer</option>
                  <option value="Viewer">Viewer</option>
                </select>
                <p className="text-xs text-muted-foreground mt-1">Role automatically sets default permissions</p>
              </div>

              {/* Permissions Section */}
              <div>
                <div className="mb-3">
                  <h3 className="text-sm font-bold text-foreground">Permissions</h3>
                  <p className="text-xs text-muted-foreground mt-1">Customize specific access levels for this team member</p>
                </div>
                <div className="space-y-2 bg-muted/30 border border-border/50 rounded-lg p-4">
                  {permissionsList.map((permission) => (
                    <label
                      key={permission.id}
                      className="flex items-start gap-3 p-2 hover:bg-muted/50 rounded cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPermissions.includes(permission.id)}
                        onChange={() => togglePermission(permission.id)}
                        className="w-4 h-4 mt-0.5 rounded border-border cursor-pointer accent-primary"
                      />
                      <div>
                        <p className="font-medium text-foreground text-sm">{permission.label}</p>
                        <p className="text-xs text-muted-foreground">{permission.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Warning for edit */}
              {modalState.type === 'edit' && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg flex gap-2 text-sm">
                  <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <p className="text-muted-foreground">Changes to permissions will apply immediately</p>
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
              {modalState.type === 'edit' && (
                <button
                  onClick={() => {
                    handleDeleteTeamMember(modalState.member!.id)
                    closeModal()
                  }}
                  className="px-4 py-2 border border-red-500/30 bg-red-500/10 text-red-600 rounded-lg font-medium hover:bg-red-500/20 transition-colors text-sm"
                >
                  Remove Member
                </button>
              )}
              <button
                onClick={handleSaveTeamMember}
                className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity"
              >
                {modalState.type === 'add' ? 'Add Member' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
