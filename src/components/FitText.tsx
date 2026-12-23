import { useLayoutEffect, useRef } from 'react'
import { fitScale } from '../services/fitScale'

export function FitText({ text, size, minimumScale, wrap, className }: { text: string; size: number; minimumScale: number; wrap: boolean; className: string }) {
  const ref = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const element = ref.current
    const container = element?.parentElement
    if (!element || !container) return
    const fit = () => {
      element.style.overflowWrap = 'normal'
      const available = container.clientWidth - parseFloat(getComputedStyle(container).paddingLeft) - parseFloat(getComputedStyle(container).paddingRight)
      const { scale, fits } = fitScale(available, minimumScale, (candidate) => {
        element.style.fontSize = `${size * candidate}px`
        return element.scrollWidth
      })
      element.style.fontSize = `${size * scale}px`
      if (wrap && !fits) element.style.overflowWrap = 'anywhere'
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(container)
    return () => observer.disconnect()
  }, [text, size, minimumScale, wrap])

  return (
    <span ref={ref} className={`${className}${wrap ? ' wraps' : ' single-line'}`}>
      {text}
    </span>
  )
}
