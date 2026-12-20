'use client'

import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

/**
 * Slide the whole bed sideways by dragging an empty part of it, so things
 * dragged off the left or right edge can be brought back. Up and down stays
 * normal page scrolling (the bed has touch-action: pan-y).
 *
 * The offset is in % of the bed's width and isn't saved.
 */

const SLOP_PX = 8

type Active = { pointerId: number; startX: number; startY: number; base: number; scale: number; panning: boolean }

export function useBedPan(wrapRef: React.RefObject<HTMLElement | null>, bedRef: React.RefObject<HTMLElement | null>) {
  const [pan, setPan] = useState(0)
  const active = useRef<Active | null>(null)

  const apply = (v: number) => bedRef.current?.style.setProperty('--pan', v.toFixed(2))

  const end = () => {
    const a = active.current
    active.current = null
    if (!a?.panning) return
    setPan(parseFloat(bedRef.current?.style.getPropertyValue('--pan') ?? '0') || 0)
  }

  const handlers = {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest('[data-drag]')) return
      const wrap = wrapRef.current
      if (!wrap) return
      active.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        base: pan,
        scale: wrap.getBoundingClientRect().width / 100,
        panning: false,
      }
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const a = active.current
      if (!a || a.pointerId !== e.pointerId) return
      const mx = e.clientX - a.startX
      if (!a.panning) {
        const my = e.clientY - a.startY
        if (Math.abs(mx) < SLOP_PX || Math.abs(mx) < Math.abs(my)) return
        a.panning = true
        e.currentTarget.setPointerCapture(e.pointerId)
      }
      apply(a.base + mx / a.scale)
    },
    onPointerUp: end,
    onPointerCancel: end,
  }

  const recenter = () => {
    apply(0)
    setPan(0)
  }

  return { handlers, panned: Math.abs(pan) > 0.5, recenter, style: { '--pan': pan } }
}
