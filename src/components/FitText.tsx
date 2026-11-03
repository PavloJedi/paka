import { useLayoutEffect, useRef } from 'react'

export function FitText({ text, size, minimumScale, wrap, className }: { text: string; size: number; minimumScale: number; wrap: boolean; className: string }) {
  const ref = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const element = ref.current
    const container = element?.parentElement
    if (!element || !container) return
    const fit = () => {
      element.style.fontSize = `${size}px`
      element.style.overflowWrap = 'normal'
      const available = container.clientWidth - parseFloat(getComputedStyle(container).paddingLeft) - parseFloat(getComputedStyle(container).paddingRight)
      const natural = element.scrollWidth
      const scale = natural > available ? Math.max(minimumScale, available / natural) : 1
      element.style.fontSize = `${size * scale}px`
      if (wrap) element.style.overflowWrap = 'anywhere'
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
