export function ActionFeedback({ message, inSheet = false }: { message: string | null; inSheet?: boolean }) {
  if (!message) return null
  return (
    <div className={`action-feedback${inSheet ? ' in-sheet' : ''}`} role="status">
      {message}
    </div>
  )
}
