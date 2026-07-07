'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Shield } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'

export default function RootRedirect() {
  const { isAuthenticated, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (isLoading) return
    router.replace(isAuthenticated ? '/dashboard' : '/login')
  }, [isLoading, isAuthenticated, router])

  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
      <Shield className="w-8 h-8 text-primary animate-pulse" />
    </div>
  )
}
