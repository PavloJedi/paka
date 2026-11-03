import { App as F7App, View } from 'framework7-react'
import { useEffect, useLayoutEffect } from 'react'
import { HomePage } from './pages/HomePage'
import { ListPage } from './pages/ListPage'
import { NumberPage } from './pages/NumberPage'
import { SavedListsPage } from './pages/SavedListsPage'
import { YesNoPage } from './pages/YesNoPage'
import { toHex, toRGBTriplet } from './services/theme'
import { useTheme } from './state'

const routes = [
  { path: '/', component: HomePage },
  { path: '/number/', component: NumberPage },
  { path: '/list/', component: ListPage },
  { path: '/yes-no/', component: YesNoPage },
  { path: '/saved-lists/', component: SavedListsPage },
]

export function App() {
  const { theme, dark } = useTheme()
  const accent = theme.accent(dark)
  const accentHex = toHex(accent)
  const accentText = theme.buttonText(dark)

  useLayoutEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', dark)
    root.style.colorScheme = dark ? 'dark' : 'light'
    root.style.setProperty('--f7-theme-color', accentHex)
    root.style.setProperty('--f7-theme-color-rgb', toRGBTriplet(accent))
    root.style.setProperty('--f7-theme-color-shade', accentHex)
    root.style.setProperty('--f7-theme-color-tint', accentHex)
    root.style.setProperty('--accent-text', accentText)
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute('content', dark ? '#000000' : '#ffffff'))
  }, [dark, accentHex, accentText])

  useEffect(() => {
    let start: { x: number; y: number } | null = null
    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0]
      start = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
    }
    const onTouchMove = (event: TouchEvent) => {
      if (!start) return
      const touch = event.touches[0]
      if (Math.hypot(touch.clientX - start.x, touch.clientY - start.y) < 10) event.stopPropagation()
      else start = null
    }
    window.addEventListener('touchstart', onTouchStart, { capture: true, passive: true })
    window.addEventListener('touchmove', onTouchMove, { capture: true, passive: true })
    return () => {
      window.removeEventListener('touchstart', onTouchStart, { capture: true })
      window.removeEventListener('touchmove', onTouchMove, { capture: true })
    }
  }, [])

  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const root = document.documentElement
    const sync = () => {
      root.style.setProperty('--app-height', `${viewport.height}px`)
      root.classList.toggle('keyboard-open', window.innerHeight - viewport.height > 120)
      if (window.scrollY !== 0 || viewport.offsetTop !== 0) window.scrollTo(0, 0)
    }
    sync()
    viewport.addEventListener('resize', sync)
    viewport.addEventListener('scroll', sync)
    window.addEventListener('scroll', sync)
    return () => {
      viewport.removeEventListener('resize', sync)
      viewport.removeEventListener('scroll', sync)
      window.removeEventListener('scroll', sync)
    }
  }, [])

  return (
    <F7App theme="ios" routes={routes} touch={{ tapHold: false, activeState: true }} popup={{ swipeToClose: true }}>
      <View main url="/" iosSwipeBack browserHistory={false} />
    </F7App>
  )
}
