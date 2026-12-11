import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

const appName = import.meta.env.VITE_APP_NAME || 'Barber App'

const pageHeading = () => document.querySelector<HTMLElement>('main h1') ?? document.querySelector<HTMLElement>('h1')

// the tab is named after the page heading and, after each navigation, the heading takes focus so screen readers announce it
export function useRouteFocus() {
  const { pathname } = useLocation()
  const lastPath = useRef<string | null>(null)

  useEffect(() => {
    const syncTitle = () => {
      const title = pageHeading()?.textContent?.trim()
      const next = title && title !== appName ? `${title} · ${appName}` : appName
      if (document.title !== next) document.title = next
    }
    syncTitle()
    const observer = new MutationObserver(syncTitle)
    observer.observe(document.body, { subtree: true, childList: true, characterData: true })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const moveFocus = lastPath.current !== null && lastPath.current !== pathname
    lastPath.current = pathname
    if (!moveFocus) return
    let frame = 0
    let tries = 0

    const focusHeading = () => {
      const heading = pageHeading()
      if (!heading) {
        if (tries++ < 120) frame = requestAnimationFrame(focusHeading)
        return
      }
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }

    focusHeading()
    return () => cancelAnimationFrame(frame)
  }, [pathname])
}
