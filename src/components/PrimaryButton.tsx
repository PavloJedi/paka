export function PrimaryButton({ title, disabled, onClick }: { title: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" className="primary-button" disabled={disabled} onClick={onClick}>
      {title}
    </button>
  )
}

export function DockButton({ title, disabled, onClick }: { title: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" className="dock-button" disabled={disabled} onClick={onClick}>
      {title}
    </button>
  )
}
