export function Glyph({ name, className = '' }: { name: string; className?: string }) {
  return (
    <i className={`f7-icons glyph ${className}`} aria-hidden="true">
      {name}
    </i>
  )
}
