'use client'

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

/**
 * Drag things around on the bed. Moves stay on this device only: they are
 * kept in localStorage and never sent anywhere.
 *
 * Offsets are in % of the bed's width (like item positions), and phones and
 * bigger screens keep separate arrangements because their layouts differ.
 *
 * Touch: press and hold briefly to pick something up, so a normal swipe
 * still scrolls the page. Mouse and pen: drag straight away.
 */

export type Move = { dx: number; dy: number; z: number }
type Layout = 'narrow' | 'wide'
type Moves = Record<Layout, Record<string, Move>>

const STORAGE_KEY = 'holiday2026:moves'
const HOLD_MS = 220
const SLOP_PX = 8
const WIDE_MIN_PX = 700

function load(): Moves {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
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
  startScroll: number
  // How far the item may travel, in % of bed width: anywhere on screen
  // across, anywhere from the top of the page to the bottom of the bed down
  limits: { minX: number; maxX: number; minY: number; maxY: number }
  lastX: number
  lastY: number
  lifted: boolean
  timer: number | null
  scrollRaf: number | null
}

// Dragging this close to the top or bottom of the screen scrolls the page
const EDGE_PX = 64
const EDGE_SPEED = 14

export function useBedDrag(bedRef: React.RefObject<HTMLElement | null>) {
  const [moves, setMoves] = useState<Moves>({ narrow: {}, wide: {} })
  const [layout, setLayout] = useState<Layout>('narrow')
  const active = useRef<Active | null>(null)
  const justDragged = useRef(false)
  const topZ = useRef(100)

  // Read saved moves after hydration so server and client markup match
  useEffect(() => {
    const m = load()
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from localStorage
    setMoves(m)
    const zs = [...Object.values(m.narrow), ...Object.values(m.wide)].map((v) => v.z)
    topZ.current = Math.max(100, ...zs)
  }, [])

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

  const save = useCallback((next: Moves) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Storage full or blocked: moves just won't survive a reload
    }
  }, [])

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
    if (a.timer) window.clearTimeout(a.timer)
    if (a.scrollRaf) cancelAnimationFrame(a.scrollRaf)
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
      const next = { ...prev, [layout]: { ...prev[layout], [a.id]: { dx, dy, z: topZ.current } } }
      save(next)
      return next
    })
  }

  const place = (a: Active) => {
    const { minX, maxX, minY, maxY } = a.limits
    const mx = a.lastX - a.startX
    const my = a.lastY - a.startY + (window.scrollY - a.startScroll)
    const dx = Math.max(minX, Math.min(maxX, a.base.dx + mx / a.scale))
    const dy = Math.max(minY, Math.min(maxY, a.base.dy + my / a.scale))
    a.el.style.setProperty('--dx', dx.toFixed(2))
    a.el.style.setProperty('--dy', dy.toFixed(2))
  }

  const handlers = (id: string) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.button !== 0 || active.current) return
      const bed = bedRef.current
      if (!bed) return
      const el = e.currentTarget
      const base = moves[layout][id] ?? { dx: 0, dy: 0, z: 0 }
      const bedRect = bed.getBoundingClientRect()
      const scale = bedRect.width / 100
      const r = el.getBoundingClientRect()
      const vw = document.documentElement.clientWidth
      const a: Active = {
        id,
        el,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        base,
        scale,
        startScroll: window.scrollY,
        limits: {
          minX: base.dx - r.left / scale,
          maxX: base.dx + (vw - r.right) / scale,
          minY: base.dy - (r.top + window.scrollY) / scale,
          maxY: base.dy + (bedRect.bottom - r.bottom) / scale,
        },
        lastX: e.clientX,
        lastY: e.clientY,
        lifted: false,
        timer: null,
        scrollRaf: null,
      }
      active.current = a
      if (e.pointerType === 'touch') {
        a.timer = window.setTimeout(() => {
          a.timer = null
          if (active.current === a) lift(a)
        }, HOLD_MS)
      }
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const a = active.current
      if (!a || a.pointerId !== e.pointerId) return
      const mx = e.clientX - a.startX
      const my = e.clientY - a.startY
      if (!a.lifted) {
        if (Math.hypot(mx, my) < SLOP_PX) return
        if (e.pointerType === 'touch') {
          // Moved before the hold finished: it's a scroll, not a drag
          finish(false)
          return
        }
        lift(a)
      }
      if (!a.el.hasPointerCapture(e.pointerId)) a.el.setPointerCapture(e.pointerId)
      a.lastX = e.clientX
      a.lastY = e.clientY
      place(a)
      // Near the top or bottom edge, keep scrolling while the finger rests there
      if (!a.scrollRaf) {
        const tick = () => {
          if (active.current !== a) return
          const y = a.lastY
          const v = y < EDGE_PX ? -EDGE_SPEED : y > window.innerHeight - EDGE_PX ? EDGE_SPEED : 0
          if (v) {
            window.scrollBy(0, v)
            place(a)
            a.scrollRaf = requestAnimationFrame(tick)
          } else {
            a.scrollRaf = null
          }
        }
        tick()
      }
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
    return m ? { '--dx': m.dx, '--dy': m.dy, zIndex: m.z } : undefined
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

  return { handlers, moveStyle, hasMoves, reset }
}
