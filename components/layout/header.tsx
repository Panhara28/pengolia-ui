'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bell, ChevronDown, User, LogOut, Shield, CheckCircle2, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { useProjects } from '@/hooks/use-projects'
import { useScans } from '@/hooks/use-scans'

const LAST_SEEN_KEY = 'pentestflow.notifications-last-seen'

function timeAgo(iso: string | null): string {
  if (!iso) return ''
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export function Header() {
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [showProjectMenu, setShowProjectMenu] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [lastSeen, setLastSeen] = useState<string | null>(null)
  const { user, logout } = useAuth()
  const router = useRouter()
  const { projects, isLoading: projectsLoading } = useProjects({ page_size: 100 })
  const { scans } = useScans()

  useEffect(() => {
    setLastSeen(typeof window !== 'undefined' ? window.localStorage.getItem(LAST_SEEN_KEY) : null)
  }, [])

  // "Notifications" are recent scan activity (completed/failed), since that's
  // the one event stream every role can see -- audit logs are admin-only.
  const recentActivity = scans
    .filter((s) => s.status === 'Completed' || s.status === 'Failed')
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 5)

  const unreadCount = lastSeen
    ? recentActivity.filter((s) => new Date(s.updated_at).getTime() > new Date(lastSeen).getTime()).length
    : recentActivity.length

  const toggleNotifications = () => {
    const opening = !showNotifications
    setShowNotifications(opening)
    if (opening && typeof window !== 'undefined') {
      const now = new Date().toISOString()
      window.localStorage.setItem(LAST_SEEN_KEY, now)
      setLastSeen(now)
    }
  }

  return (
    <header className="bg-card border-b border-border sticky top-0 z-40">
      <div className="flex items-center justify-between px-6 py-4">
        {/* Left side - Project selector */}
        <div className="flex-1 relative">
          <button
            onClick={() => setShowProjectMenu(!showProjectMenu)}
            className="flex items-center gap-2 text-sm font-medium text-foreground hover:text-primary transition-colors"
          >
            <span className="text-muted-foreground">Project:</span>
            <span>All Projects</span>
            <ChevronDown className="w-4 h-4" />
          </button>

          {showProjectMenu && (
            <div className="absolute left-0 mt-2 w-64 bg-card border border-border rounded-lg shadow-lg overflow-hidden z-50">
              <Link
                href="/projects"
                onClick={() => setShowProjectMenu(false)}
                className="block px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors border-b border-border"
              >
                All Projects
              </Link>
              <div className="max-h-72 overflow-y-auto py-1">
                {projectsLoading ? (
                  <p className="px-4 py-2 text-xs text-muted-foreground">Loading…</p>
                ) : projects.length === 0 ? (
                  <p className="px-4 py-2 text-xs text-muted-foreground">No projects yet</p>
                ) : (
                  projects.map((project) => (
                    <button
                      key={project.id}
                      onClick={() => {
                        setShowProjectMenu(false)
                        router.push(`/projects?search=${encodeURIComponent(project.name)}`)
                      }}
                      className="w-full px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors text-left truncate"
                    >
                      {project.name}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right side - Actions and profile */}
        <div className="flex items-center gap-4">
          {/* New Scan Button */}
          <Link
            href="/scans/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Zap className="w-4 h-4" />
            New Scan
          </Link>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={toggleNotifications}
              className="relative p-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-card border border-border rounded-lg shadow-lg overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-border">
                  <p className="text-sm font-bold text-foreground">Recent Scan Activity</p>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {recentActivity.length === 0 ? (
                    <p className="px-4 py-6 text-sm text-muted-foreground text-center">No recent scan activity</p>
                  ) : (
                    recentActivity.map((scan) => (
                      <Link
                        key={scan.id}
                        href={`/scans/${scan.id}`}
                        onClick={() => setShowNotifications(false)}
                        className="flex items-start gap-3 px-4 py-3 hover:bg-muted transition-colors border-b border-border last:border-b-0"
                      >
                        {scan.status === 'Completed' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-foreground truncate">
                            {scan.scan_type} {scan.status === 'Completed' ? 'completed' : 'failed'}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">{scan.target_url}</p>
                          <p className="text-xs text-muted-foreground">{timeAgo(scan.updated_at)}</p>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Menu */}
          <div className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2 p-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <div className="w-8 h-8 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
              <ChevronDown className="w-4 h-4" />
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-card border border-border rounded-lg shadow-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-border">
                  <p className="text-sm font-medium text-foreground">{user?.full_name ?? 'Loading…'}</p>
                  <p className="text-xs text-muted-foreground">{user?.email ?? ''}</p>
                </div>
                <nav className="py-1">
                  <Link
                    href="/profile"
                    onClick={() => setShowProfileMenu(false)}
                    className="px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors flex items-center gap-2"
                  >
                    <User className="w-4 h-4" />
                    Profile
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setShowProfileMenu(false)}
                    className="block px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors"
                  >
                    Settings
                  </Link>
                </nav>
                <div className="border-t border-border py-1">
                  <button
                    onClick={() => logout()}
                    className="w-full px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors text-left flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

function Zap(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8Z" />
    </svg>
  )
}
