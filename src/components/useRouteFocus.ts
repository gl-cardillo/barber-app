import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

const appName = import.meta.env.VITE_APP_NAME || 'Barber App'

// after each navigation the new page's heading names the tab and takes focus, so screen readers announce it
export function useRouteFocus() {
  const { pathname } = useLocation()
  const firstLoad = useRef(true)

  useEffect(() => {
    const moveFocus = !firstLoad.current
    firstLoad.current = false
    let frame = 0
    let tries = 0

    const apply = () => {
      const heading = document.querySelector<HTMLElement>('main h1') ?? document.querySelector<HTMLElement>('h1')
      if (!heading && tries++ < 120) {
        frame = requestAnimationFrame(apply)
        return
      }
      const title = heading?.textContent?.trim()
      document.title = title && title !== appName ? `${title} · ${appName}` : appName
      if (moveFocus && heading) {
        heading.tabIndex = -1
        heading.focus({ preventScroll: true })
      }
    }

    apply()
    return () => cancelAnimationFrame(frame)
  }, [pathname])
}
