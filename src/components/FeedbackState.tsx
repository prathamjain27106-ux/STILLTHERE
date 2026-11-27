interface FeedbackStateProps {
  title: string
  message: string
  loading?: boolean
  actionLabel?: string
  onAction?: () => void
}

export function FeedbackState({ title, message, loading = false, actionLabel, onAction }: FeedbackStateProps) {
  return (
    <section className={`feedback-state${loading ? ' feedback-state--loading' : ''}`} role={loading ? 'status' : 'alert'}>
      {loading && <span className="loading-spinner" aria-hidden="true" />}
      <h2>{title}</h2>
      <p>{message}</p>
      {actionLabel && onAction && <button className="button button--quiet" onClick={onAction} type="button">{actionLabel}</button>}
    </section>
  )
}
