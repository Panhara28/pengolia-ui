'use client'

import DashboardLayout from '@/app/dashboard-layout'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/components/ui/toast'
import * as authApi from '@/lib/api/auth'
import { useEffect, useState } from 'react'
import type { ApiError } from '@/lib/api/types'

export default function ProfilePage() {
  const { user, refreshCurrentUser } = useAuth()
  const { toast } = useToast()

  const [fullName, setFullName] = useState('')
  const [isSavingName, setIsSavingName] = useState(false)
  const [nameError, setNameError] = useState<string | null>(null)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSavingPassword, setIsSavingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  useEffect(() => {
    if (user) setFullName(user.full_name)
  }, [user])

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault()
    setNameError(null)
    setIsSavingName(true)
    try {
      await authApi.updateProfile({ full_name: fullName })
      await refreshCurrentUser()
      toast('Profile updated')
    } catch (err) {
      setNameError((err as ApiError).detail ?? 'Failed to update profile')
    } finally {
      setIsSavingName(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordError(null)
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match')
      return
    }
    setIsSavingPassword(true)
    try {
      await authApi.updateProfile({ password: newPassword })
      setNewPassword('')
      setConfirmPassword('')
      toast('Password changed')
    } catch (err) {
      setPasswordError((err as ApiError).detail ?? 'Failed to change password')
    } finally {
      setIsSavingPassword(false)
    }
  }

  return (
    <DashboardLayout>
      <div className="flex-1 p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Profile</h1>
          <p className="text-muted-foreground">Manage your account details</p>
        </div>

        <div className="max-w-2xl space-y-6">
          <section className="bg-card border border-border rounded-lg p-6">
            <h2 className="text-lg font-bold text-foreground mb-4">Account</h2>
            <div className="grid grid-cols-2 gap-4 text-sm mb-2">
              <div>
                <p className="text-muted-foreground mb-1">Email</p>
                <p className="text-foreground font-medium">{user?.email}</p>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">Role</p>
                <p className="text-foreground font-medium">{user?.role}</p>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">Member Since</p>
                <p className="text-foreground font-medium">
                  {user ? new Date(user.created_at).toLocaleDateString() : ''}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">Status</p>
                <p className="text-foreground font-medium">{user?.is_active ? 'Active' : 'Inactive'}</p>
              </div>
            </div>
          </section>

          <section className="bg-card border border-border rounded-lg p-6">
            <h2 className="text-lg font-bold text-foreground mb-4">Display Name</h2>
            <form onSubmit={handleSaveName} className="space-y-4">
              {nameError && (
                <div className="px-4 py-3 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">
                  {nameError}
                </div>
              )}
              <div>
                <label className="block text-sm font-bold text-foreground mb-2">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingName}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
                >
                  {isSavingName ? 'Saving…' : 'Save Name'}
                </button>
              </div>
            </form>
          </section>

          <section className="bg-card border border-border rounded-lg p-6">
            <h2 className="text-lg font-bold text-foreground mb-4">Change Password</h2>
            <form onSubmit={handleChangePassword} className="space-y-4">
              {passwordError && (
                <div className="px-4 py-3 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">
                  {passwordError}
                </div>
              )}
              <div>
                <label className="block text-sm font-bold text-foreground mb-2">New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-foreground mb-2">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingPassword}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
                >
                  {isSavingPassword ? 'Saving…' : 'Change Password'}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </DashboardLayout>
  )
}
