import { Preloader } from 'framework7-react'
import type { ReactNode } from 'react'

export function RandomizerLayout({
  result,
  dock,
  dimmed,
  busy,
  variant,
}: {
  result: ReactNode
  dock: ReactNode
  dimmed: number | null
  busy: boolean
  variant: 'number' | 'list' | 'yesno'
}) {
  return (
    <div className={`randomizer mode-${variant}`}>
      <div className="result-area">
        <div className="result-frame" style={{ opacity: dimmed ?? 1 }}>
          {result}
        </div>
        {busy && (
          <div className="result-busy">
            <Preloader size={37} />
          </div>
        )}
      </div>
      <div className="dock">{dock}</div>
    </div>
  )
}
