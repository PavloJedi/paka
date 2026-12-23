import { useLayoutEffect, useRef } from 'react'
import { FitText } from './FitText'
import { Glyph } from './Glyph'

function singleResultSize(value: string, numeric: boolean): number {
  if (numeric) return 96
  const length = [...value].length
  if (length < 12) return 96
  if (length < 40) return 56
  return 36
}

export function ResultCard({
  values,
  placeholder,
  numeric = false,
  scrollsToTopOnNewResults = false,
  animateNew = false,
}: {
  values: string[]
  placeholder: string
  numeric?: boolean
  scrollsToTopOnNewResults?: boolean
  animateNew?: boolean
}) {
  const scroller = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (scrollsToTopOnNewResults && scroller.current) scroller.current.scrollTop = 0
  }, [values, scrollsToTopOnNewResults])

  const label = values.length === 0 ? placeholder : values.join(', ')
  const animation = animateNew ? ' appear' : ''

  return (
    <div className="result-scroll" ref={scroller} aria-label={label} role="group">
      <div className={`result-stage${values.length > 1 ? ' top' : ''}`}>
        {values.length === 0 && (
          <>
            <Glyph name="wand_stars" className="result-empty-icon" />
            {placeholder && <p className="result-placeholder">{placeholder}</p>}
          </>
        )}
        {values.length === 1 && (
          <div className={`result-single${animation}`}>
            <FitText text={values[0]} size={singleResultSize(values[0], numeric)} minimumScale={numeric ? 0.1 : 0.35} wrap={!numeric} className="result-value selectable" />
          </div>
        )}
        {values.length > 1 && (
          <div className="result-grid">
            {values.map((value, index) => (
              <div className={`result-tile${index === 0 ? animation : ''}`} key={values.length - index}>
                <FitText text={value} size={28} minimumScale={0.45} wrap className="result-tile-value selectable" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
