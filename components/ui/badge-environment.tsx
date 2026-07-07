import { ProjectEnvironment } from '@/lib/api/types'

interface EnvironmentBadgeProps {
  environment: ProjectEnvironment
  className?: string
}

export function EnvironmentBadge({ environment, className = '' }: EnvironmentBadgeProps) {
  const styles: Record<ProjectEnvironment, string> = {
    Local: 'bg-purple-600 text-white',
    Staging: 'bg-amber-600 text-white',
    QA: 'bg-cyan-600 text-white',
    Internal: 'bg-teal-600 text-white',
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium ${styles[environment]} ${className}`}>
      {environment}
    </span>
  )
}
