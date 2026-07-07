import { ScanStatus } from '@/lib/api/types'

interface StatusBadgeProps {
  status: ScanStatus
  className?: string
}

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const styles: Record<ScanStatus, string> = {
    Queued: 'bg-slate-700 text-slate-100',
    Running: 'bg-blue-600 text-white animate-pulse',
    Completed: 'bg-emerald-600 text-white',
    Failed: 'bg-red-600 text-white',
    Cancelled: 'bg-slate-500 text-white',
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status]} ${className}`}>
      {status}
    </span>
  )
}
