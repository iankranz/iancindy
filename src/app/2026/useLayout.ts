'use client'

import { useSyncExternalStore } from 'react'

/**
 * Phones get their own canvas (400px wide, objects arranged in a tall
 * column) and everything else the wide one (1200px). The CSS picks the same
 * way with the matching media query, so nothing flashes on load.
 */
export type Layout = 'narrow' | 'wide'

export const NARROW_QUERY = '(max-width: 699px)'

// The layout editor can pick a layout regardless of screen size
let forced: Layout | null = null
const listeners = new Set<() => void>()

/** Layout editor only: show this layout whatever the screen size (null = by screen). */
export function forceLayout(layout: Layout | null) {
  forced = layout
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void) {
  const q = window.matchMedia(NARROW_QUERY)
  q.addEventListener('change', cb)
  listeners.add(cb)
  return () => {
    q.removeEventListener('change', cb)
    listeners.delete(cb)
  }
}

export function useLayout(): Layout {
  return useSyncExternalStore(
    subscribe,
    () => forced ?? (window.matchMedia(NARROW_QUERY).matches ? 'narrow' : 'wide'),
    () => 'wide'
  )
}

/** The layout the editor forced, if any. */
export function useForcedLayout(): Layout | null {
  return useSyncExternalStore(
    subscribe,
    () => forced,
    () => null
  )
}
