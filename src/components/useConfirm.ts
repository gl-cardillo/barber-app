import { useEffect, useId, useRef, useState } from 'react'

// inline confirms replace the button that opened them, so focus is moved by hand or it falls back to the page top
export function useConfirm<T extends HTMLElement = HTMLButtonElement>() {
  const [confirming, setConfirming] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const firstRef = useRef<T>(null)
  const toggled = useRef(false)
  const titleId = useId()

  useEffect(() => {
    if (!toggled.current) return
    toggled.current = false
    if (confirming) firstRef.current?.focus()
    else triggerRef.current?.focus()
  }, [confirming])

  const set = (next: boolean) => {
    toggled.current = true
    setConfirming(next)
  }

  return { confirming, open: () => set(true), close: () => set(false), triggerRef, firstRef, titleId }
}
