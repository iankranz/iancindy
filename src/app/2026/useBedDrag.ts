'use client'

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

/**
 * Drag things around on the bed. Moves stay on this device only: they are
 * kept in localStorage and never sent anywhere.
 *
 * Offsets are in % of the bed's width (like item positions), and phones and
 * bigger screens keep separate arrangements because their layouts differ.
 *
 * Works like a canvas: touch, mouse and pen all drag straight away (the
 * items have touch-action: none), and things can be dragged off the screen.
 * The page still scrolls from any empty part of the bed.
 */

/** dr (degrees) and dw (% of bed width) are only set in the layout editor. */
export type Move = { dx: number; dy: number; z: number; dr?: number; dw?: number }
export type Layout = 'narrow' | 'wide'
type Moves = Record<Layout, Record<string, Move>>

const STORAGE_KEY = 'holiday2026:moves'
// The layout editor (/2026#layout) keeps its own draft so visitor moves stay separate
const EDITOR_KEY = 'holiday2026:layout-draft'
const SLOP_PX = 8
const WIDE_MIN_PX = 700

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
  minDy: number
  lifted: boolean
}

export function useBedDrag(bedRef: React.RefObject<HTMLElement | null>, editing = false) {
  const key = editing ? EDITOR_KEY : STORAGE_KEY
  const [moves, setMoves] = useState<Moves>({ narrow: {}, wide: {} })
  const [layout, setLayout] = useState<Layout>('narrow')
  const [selected, setSelected] = useState<string | null>(null)
  const active = useRef<Active | null>(null)
  const justDragged = useRef(false)
  const topZ = useRef(100)

  // Read saved moves after hydration so server and client markup match
  useEffect(() => {
    const m = load(key)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore from localStorage
    setMoves(m)
    const zs = [...Object.values(m.narrow), ...Object.values(m.wide)].map((v) => v.z)
    topZ.current = Math.max(100, ...zs)
  }, [key])

  useEffect(() => {
    const bed = bedRef.current
    if (!bed) return
    const ro = new ResizeObserver(([entry]) => {
      setLayout(entry.contentRect.width >= WIDE_MIN_PX ? 'wide' : 'narrow')
    })
    ro.observe(bed)
    return () => ro.disconnect()
  }, [bedRef])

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
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        // Storage full or blocked: moves just won't survive a reload
      }
    },
    [key]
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
    setMoves((prev) => {
      const next = {
        ...prev,
        [layout]: { ...prev[layout], [a.id]: { ...prev[layout][a.id], dx, dy, z: topZ.current } },
      }
      save(next)
      return next
    })
  }

  const handlers = (id: string) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.button !== 0 || active.current) return
      const bed = bedRef.current
      if (!bed) return
      const el = e.currentTarget
      if (editing) setSelected(id)
      const scale = bed.getBoundingClientRect().width / 100
      const base = moves[layout][id] ?? { dx: 0, dy: 0, z: 0 }
      const pageTop = el.getBoundingClientRect().top + window.scrollY
      const a: Active = {
        id,
        el,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        base,
        scale,
        minDy: base.dy - pageTop / scale,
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
      // Anywhere on the page, just not above its very top, where nothing could scroll back to it
      a.el.style.setProperty('--dy', Math.max(a.minDy, a.base.dy + my / a.scale).toFixed(2))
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
    setMoves(next)
    save(next)
    bedRef.current?.querySelectorAll<HTMLElement>('[data-drag]').forEach((el) => {
      el.style.removeProperty('--dx')
      el.style.removeProperty('--dy')
      el.style.removeProperty('z-index')
    })
  }

  return { handlers, moveStyle, hasMoves, reset, layout, moves: moves[layout], selected, adjust }
}
