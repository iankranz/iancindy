'use client'

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { isSharedMoves, type SharedMoves } from './moves'
import { useLayout, type Layout } from './useLayout'

/**
 * Drag things around on the bed. Everyone shares one arrangement: moves are
 * sent to /api/moves, and we poll every few seconds so things other people
 * move glide over to their new spots. "Make the bed" tidies it for everyone.
 *
 * The layout editor (/2026#layout) is the exception: its moves stay on this
 * device, in localStorage, so drafting a layout never touches the shared bed.
 *
 * Offsets are in % of the bed's width (like item positions). Phones and
 * bigger screens keep separate arrangements because their layouts differ.
 *
 * Works like a canvas: touch, mouse and pen all drag straight away (the
 * items have touch-action: none), and things can be dragged off the screen.
 * The page still scrolls from any empty part of the bed.
 */

/** dr (degrees) and dw (% of bed width) are only set in the layout editor. */
export type Move = { dx: number; dy: number; z: number; dr?: number; dw?: number }
type Moves = Record<Layout, Record<string, Move>>

// The layout editor (/2026#layout) keeps its draft on this device
const EDITOR_KEY = 'holiday2026:layout-draft'
const POLL_MS = 3000
/** How long something someone else moved takes to glide over */
export const GLIDE_MS = 900
const SLOP_PX = 8
/** Sent by useBedPan when a second finger turns a drag into a pinch. */
export const PINCH_EVENT = 'holiday2026:pinch'

function load(key: string): Moves {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const m = JSON.parse(raw)
      return { narrow: m.narrow ?? {}, wide: m.wide ?? {} }
    }
  } catch {
    // Private mode or bad data: start fresh
  }
  return { narrow: {}, wide: {} }
}

type Active = {
  id: string
  el: HTMLElement
  pointerId: number
  startX: number
  startY: number
  base: Move
  scale: number // px per % of bed width
  lifted: boolean
}

/** Did anything (other than what's in our hand) move between a and b? */
function changedIds(a: Record<string, Move>, b: Record<string, Move>, skip?: string) {
  const ids = new Set([...Object.keys(a), ...Object.keys(b)])
  return [...ids].filter((id) => id !== skip && (a[id]?.dx !== b[id]?.dx || a[id]?.dy !== b[id]?.dy))
}

async function post(body: object): Promise<SharedMoves | null> {
  try {
    const res = await fetch('/api/moves', { method: 'POST', body: JSON.stringify(body) })
    const data = await res.json()
    return isSharedMoves(data) ? data : null
  } catch {
    return null
  }
}

export function useBedDrag(bedRef: React.RefObject<HTMLElement | null>, editing = false) {
  const key = EDITOR_KEY
  const [moves, setMoves] = useState<Moves>({ narrow: {}, wide: {} })
  const movesRef = useRef(moves)
  useEffect(() => {
    movesRef.current = moves
  })
  const [gliding, setGliding] = useState<Set<string>>(new Set())
  const pending = useRef(0) // our own requests in flight; skip polls meanwhile
  const layout = useLayout()
  const [selected, setSelected] = useState<string | null>(null)
  const active = useRef<Active | null>(null)
  const justDragged = useRef(false)
  const topZ = useRef(100)
  const fingers = useRef(new Set<number>())

  /**
   * Take the shared arrangement from the server. Anything someone else moved
   * glides there; whatever we're holding right now stays in our hand.
   */
  const take = useCallback((data: SharedMoves, fromOthers: boolean) => {
    const held = active.current?.id
    const prev = movesRef.current
    const next: Moves = { narrow: { ...data.narrow }, wide: { ...data.wide } }
    for (const l of ['narrow', 'wide'] as const) {
      if (held && prev[l][held]) next[l][held] = prev[l][held]
      else if (held) delete next[l][held]
    }
    if (fromOthers) {
      const moved = [...changedIds(prev.narrow, next.narrow, held), ...changedIds(prev.wide, next.wide, held)]
      if (moved.length) {
        setGliding(new Set(moved))
        window.setTimeout(() => setGliding(new Set()), GLIDE_MS)
      }
    }
    const zs = [...Object.values(next.narrow), ...Object.values(next.wide)].map((v) => v.z)
    topZ.current = Math.max(topZ.current, 100, ...zs)
    movesRef.current = next
    setMoves(next)
  }, [])

  // The shared bed: load it, then keep up with everyone else
  useEffect(() => {
    if (editing) return
    let stop = false
    let first = true
    const poll = async () => {
      if (document.hidden || pending.current || active.current) return
      try {
        const res = await fetch('/api/moves', { cache: 'no-store' })
        const data = await res.json()
        if (!stop && !pending.current && isSharedMoves(data)) take(data, !first)
        first = false
      } catch {
        // Offline or the function is cold: try again next time
      }
    }
    poll()
    const timer = window.setInterval(poll, POLL_MS)
    return () => {
      stop = true
      window.clearInterval(timer)
    }
  }, [editing, take])

  // Shared moves go to the server; we show them straight away and settle on its answer
  const send = useCallback(
    async (body: object) => {
      pending.current += 1
      const data = await post(body)
      pending.current -= 1
      if (data) take(data, false)
    },
    [take]
  )

  // The editor's draft lives on this device; read it after hydration so markup matches
  useEffect(() => {
    if (!editing) return
    const m = load(key)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore from localStorage
    setMoves(m)
    const zs = [...Object.values(m.narrow), ...Object.values(m.wide)].map((v) => v.z)
    topZ.current = Math.max(100, ...zs)
    return () => {
      // Back to the shared bed: the poll fills it in again
      setMoves({ narrow: {}, wide: {} })
    }
  }, [key, editing])

  // A pinch that starts on an item zooms instead: put the item back
  useEffect(() => {
    const cancel = () => {
      const a = active.current
      if (!a) return
      a.el.style.setProperty('--dx', String(a.base.dx))
      a.el.style.setProperty('--dy', String(a.base.dy))
      if (a.el.hasPointerCapture(a.pointerId)) a.el.releasePointerCapture(a.pointerId)
      active.current = null
      delete a.el.dataset.lifted
    }
    // Count fingers so a second one never starts its own drag
    const downs = (e: PointerEvent) => fingers.current.add(e.pointerId)
    const ups = (e: PointerEvent) => fingers.current.delete(e.pointerId)
    window.addEventListener(PINCH_EVENT, cancel)
    window.addEventListener('pointerdown', downs, true)
    window.addEventListener('pointerup', ups, true)
    window.addEventListener('pointercancel', ups, true)
    return () => {
      window.removeEventListener(PINCH_EVENT, cancel)
      window.removeEventListener('pointerdown', downs, true)
      window.removeEventListener('pointerup', ups, true)
      window.removeEventListener('pointercancel', ups, true)
    }
  }, [])

  // While something is lifted, stop the page from scrolling under the finger.
  // This has to be a non-passive native listener; React's are passive.
  useEffect(() => {
    const stop = (e: TouchEvent) => {
      if (active.current?.lifted) e.preventDefault()
    }
    document.addEventListener('touchmove', stop, { passive: false })
    return () => document.removeEventListener('touchmove', stop)
  }, [])

  const save = useCallback(
    (next: Moves) => {
      if (!editing) return
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        // Storage full or blocked: moves just won't survive a reload
      }
    },
    [key, editing]
  )

  const lift = (a: Active) => {
    a.lifted = true
    a.el.dataset.lifted = 'true'
    topZ.current += 1
    a.el.style.zIndex = String(topZ.current)
    if ('vibrate' in navigator) navigator.vibrate?.(8)
  }

  const finish = (commit: boolean) => {
    const a = active.current
    if (!a) return
    active.current = null
    delete a.el.dataset.lifted
    if (!a.lifted) return
    justDragged.current = true
    // Swallow the click that follows a drag, then forget about it
    window.setTimeout(() => (justDragged.current = false), 0)
    if (!commit) return
    const dx = parseFloat(a.el.style.getPropertyValue('--dx')) || 0
    const dy = parseFloat(a.el.style.getPropertyValue('--dy')) || 0
    const prev = movesRef.current
    const next = {
      ...prev,
      [layout]: { ...prev[layout], [a.id]: { ...prev[layout][a.id], dx, dy, z: topZ.current } },
    }
    movesRef.current = next
    setMoves(next)
    save(next)
    if (!editing) send({ layout, id: a.id, dx, dy })
  }

  const handlers = (id: string) => ({
    'data-glide': gliding.has(id) || undefined,
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.button !== 0 || active.current || fingers.current.size > 1) return
      const bed = bedRef.current
      if (!bed) return
      const el = e.currentTarget
      if (editing) setSelected(id)
      const scale = bed.getBoundingClientRect().width / 100
      const base = moves[layout][id] ?? { dx: 0, dy: 0, z: 0 }
      const a: Active = {
        id,
        el,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        base,
        scale,
        lifted: false,
      }
      active.current = a
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const a = active.current
      if (!a || a.pointerId !== e.pointerId) return
      const mx = e.clientX - a.startX
      const my = e.clientY - a.startY
      if (!a.lifted) {
        if (Math.hypot(mx, my) < SLOP_PX) return
        lift(a)
      }
      if (!a.el.hasPointerCapture(e.pointerId)) a.el.setPointerCapture(e.pointerId)
      a.el.style.setProperty('--dx', (a.base.dx + mx / a.scale).toFixed(2))
      a.el.style.setProperty('--dy', (a.base.dy + my / a.scale).toFixed(2))
    },
    onPointerUp: () => finish(true),
    onPointerCancel: () => finish(true),
    onContextMenu: (e: React.MouseEvent) => {
      // Long-press on Android opens a menu otherwise
      if (active.current) e.preventDefault()
    },
    onClickCapture: (e: React.MouseEvent) => {
      if (justDragged.current) {
        e.preventDefault()
        e.stopPropagation()
      }
    },
  })

  /** Inline style for an item's saved move in the current layout. */
  const moveStyle = (id: string) => {
    const m = moves[layout][id]
    return m ? { '--dx': m.dx, '--dy': m.dy, '--dr': m.dr ?? 0, '--dw': m.dw ?? 0, zIndex: m.z } : undefined
  }

  /** Editor only: turn or resize an item, on top of any drag. */
  const adjust = (id: string, change: { dr?: number; dw?: number }) => {
    setMoves((prev) => {
      const m = prev[layout][id] ?? { dx: 0, dy: 0, z: topZ.current }
      const nm = { ...m, dr: (m.dr ?? 0) + (change.dr ?? 0), dw: (m.dw ?? 0) + (change.dw ?? 0) }
      const next = { ...prev, [layout]: { ...prev[layout], [id]: nm } }
      save(next)
      return next
    })
  }

  const hasMoves = Object.keys(moves[layout]).length > 0

  const reset = () => {
    const next = { ...moves, [layout]: {} }
    movesRef.current = next
    setMoves(next)
    save(next)
    if (!editing) send({ layout, reset: true })
    bedRef.current?.querySelectorAll<HTMLElement>('[data-drag]').forEach((el) => {
      el.style.removeProperty('--dx')
      el.style.removeProperty('--dy')
      el.style.removeProperty('z-index')
    })
  }

  /** Editor only: swap in a whole pasted layout (moves relative to the defaults). */
  const replace = (target: Layout, next: Record<string, Move>) => {
    if (target === layout) {
      bedRef.current?.querySelectorAll<HTMLElement>('[data-drag]').forEach((el) => {
        el.style.removeProperty('--dx')
        el.style.removeProperty('--dy')
      })
    }
    setMoves((prev) => {
      const all = { ...prev, [target]: next }
      save(all)
      return all
    })
  }

  return { handlers, moveStyle, hasMoves, reset, replace, layout, moves: moves[layout], selected, adjust }
}
