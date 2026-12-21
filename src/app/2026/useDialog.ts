'use client'

import { useCallback, useEffect, useRef } from 'react'

const CLOSE_MS = 200

/**
 * A <dialog> that opens with showModal() while `open` is true and plays a
 * closing animation (CSS on [data-closing]) before it goes away. Use
 * requestClose for every way of closing, and pass onCancel through so the
 * Escape key animates too.
 */
export function useDialog(open: boolean, onClosed: () => void) {
  const ref = useRef<HTMLDialogElement>(null)
  const timer = useRef(0)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      window.clearTimeout(timer.current)
      delete d.dataset.closing
      d.showModal()
    }
    if (!open && d.open) d.close()
  }, [open])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const requestClose = useCallback(() => {
    const d = ref.current
    if (!d?.open || d.dataset.closing) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onClosed()
      return
    }
    d.dataset.closing = 'true'
    timer.current = window.setTimeout(() => {
      delete d.dataset.closing
      onClosed()
    }, CLOSE_MS)
  }, [onClosed])

  const onCancel = useCallback(
    (e: React.SyntheticEvent<HTMLDialogElement>) => {
      e.preventDefault()
      requestClose()
    },
    [requestClose]
  )

  return { ref, requestClose, onCancel }
}
