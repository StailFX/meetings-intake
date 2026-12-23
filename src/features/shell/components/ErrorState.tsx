import { Button } from '@replica/ui'
import { ErrorStateCard } from '../styles/errorState'

export function ErrorState({
  title,
  message,
  onRetry,
  onHome,
}: {
  title: string
  message: string
  onRetry: () => void
  onHome?: () => void
}) {
  return (
    <ErrorStateCard role="alert" className="rs-card rs-error rs-error-state">
      <h2>{title}</h2>
      <p>{message}</p>
      <div className="rs-row-actions">
        <Button type="button" onClick={onRetry}>
          Повторить
        </Button>
        {onHome && (
          <Button type="button" variant="secondary" onClick={onHome}>
            К списку встреч
          </Button>
        )}
      </div>
    </ErrorStateCard>
  )
}
