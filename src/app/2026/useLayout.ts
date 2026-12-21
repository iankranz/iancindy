'use client'

import { useSyncExternalStore } from 'react'

/**
 * Phones get their own canvas (400px wide, objects arranged in a tall
 * column) and everything else the wide one (1200px). The CSS picks the same
 * way with the matching media query, so nothing flashes on load.
 */
export type Layout = 'narrow' | 'wide'

export const NARROW_QUERY = '(max-width: 699px)'

function subscribe(cb: () => void) {
  const q = window.matchMedia(NARROW_QUERY)
  q.addEventListener('change', cb)
  return () => q.removeEventListener('change', cb)
}

export function useLayout(): Layout {
  return useSyncExternalStore(
    subscribe,
    () => (window.matchMedia(NARROW_QUERY).matches ? 'narrow' : 'wide'),
    () => 'wide'
  )
}
