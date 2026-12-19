'use client'

import { useCallback, useEffect, useState } from 'react'
import type { PileItem } from './types'

/** The public pile: loads what visitors have added, and lets an admin remove things. */
export function usePile() {
  const [items, setItems] = useState<PileItem[]>([])
  const [adminKey, setAdminKey] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch('/api/pile')
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d: { items: PileItem[] }) => {
        if (!cancelled) setItems(d.items)
      })
      .catch(() => {
        // The card still works without the pile
      })
    // Open /2026#admin=<key> to get remove buttons (the hash never reaches the server)
    const m = location.hash.match(/admin=([^&]+)/)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the URL
    if (m) setAdminKey(decodeURIComponent(m[1]))
    return () => {
      cancelled = true
    }
  }, [])

  const remove = useCallback(
    async (id: string) => {
      if (!adminKey) return
      const r = await fetch(`/api/pile/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'x-admin-key': adminKey },
      })
      if (r.ok) setItems((prev) => prev.filter((i) => i.id !== id))
      else alert('Couldn’t remove it. Check the admin key.')
    },
    [adminKey],
  )

  const add = useCallback((item: PileItem) => setItems((prev) => [item, ...prev]), [])

  return { items, add, remove, isAdmin: adminKey !== null }
}
