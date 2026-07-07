import { AlertCircle, RotateCw } from 'lucide-react'

interface ErrorStateProps {
  message?: string
  onRetry?: () => void
}

export function ErrorState({ message = 'Something went wrong.', onRetry }: ErrorStateProps) {
  return (
    <div className="text-center py-16 flex flex-col items-center gap-3">
      <AlertCircle className="w-8 h-8 text-destructive" />
      <p className="text-foreground font-medium">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 bg-muted text-foreground rounded-lg font-medium hover:bg-muted/80 transition-colors text-sm"
        >
          <RotateCw className="w-4 h-4" />
          Retry
        </button>
      )}
    </div>
  )
}
