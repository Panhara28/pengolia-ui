'use client'

import Link from 'next/link'
import { Bell, ChevronDown, User, LogOut, Shield } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '@/hooks/use-auth'

export function Header() {
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [notifications] = useState(3)
  const { user, logout } = useAuth()

  return (
    <header className="bg-card border-b border-border sticky top-0 z-40">
      <div className="flex items-center justify-between px-6 py-4">
        {/* Left side - Project selector */}
        <div className="flex-1">
          <button className="flex items-center gap-2 text-sm font-medium text-foreground hover:text-primary transition-colors">
            <span className="text-muted-foreground">Project:</span>
            <span>E-Commerce Platform</span>
            <ChevronDown className="w-4 h-4" />
          </button>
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
          <button className="relative p-2 text-muted-foreground hover:text-foreground transition-colors group">
            <Bell className="w-5 h-5" />
            {notifications > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
            )}
            <span className="absolute top-0 right-0 px-1.5 py-0.5 text-xs font-semibold bg-red-500 text-white rounded-full group-hover:block hidden">
              {notifications}
            </span>
          </button>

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
                  <button className="w-full px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors text-left flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Profile
                  </button>
                  <Link href="/settings" className="block px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors">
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
