import { FindingSeverity, RiskLevel } from '@/lib/api/types'

interface SeverityBadgeProps {
  severity: FindingSeverity | RiskLevel
  className?: string
}

export function SeverityBadge({ severity, className = '' }: SeverityBadgeProps) {
  const styles: Record<string, string> = {
    Critical: 'bg-[#c41e3a] text-white',
    High: 'bg-[#ff6b35] text-white',
    Medium: 'bg-[#fca311] text-black',
    Low: 'bg-[#457b9d] text-white',
    Informational: 'bg-[#6c757d] text-white',
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[severity] ?? styles.Informational} ${className}`}>
      {severity}
    </span>
  )
}
