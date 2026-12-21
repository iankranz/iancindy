'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Slide the whole canvas (heading, bed and sign-off) sideways by dragging any
 * empty part of the page, so things dragged off the left or right edge can be
 * brought back. Up and down stays normal page scrolling (the page has
 * touch-action: pan-y).
 *
 * The offset is in % of the viewport width, kept in --pan on the page, and
 * isn't saved.
 */

const SLOP_PX = 8
// Things that handle their own taps and drags
const IGNORE = '[data-drag], [data-no-pan], button, a, input, textarea, dialog'

type Active = { pointerId: number; startX: number; startY: number; base: number; panning: boolean }

export function useBedPan(bedRef: React.RefObject<HTMLElement | null>) {
  const [pan, setPan] = useState(0)
  const panRef = useRef(0)
  const canvasRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const canvas = bedRef.current?.closest('main')
    if (!canvas) return
    canvasRef.current = canvas
    let active: Active | null = null
    const apply = (v: number) => {
      panRef.current = v
      canvas.style.setProperty('--pan', v.toFixed(2))
    }

    const down = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest(IGNORE)) return
      active = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, base: panRef.current, panning: false }
    }
    const move = (e: PointerEvent) => {
      if (!active || active.pointerId !== e.pointerId) return
      const mx = e.clientX - active.startX
      if (!active.panning) {
        const my = e.clientY - active.startY
        if (Math.abs(mx) < SLOP_PX || Math.abs(mx) < Math.abs(my)) return
        active.panning = true
      }
      apply(active.base + (mx / window.innerWidth) * 100)
    }
    const up = () => {
      if (active?.panning) setPan(panRef.current)
      active = null
    }

    canvas.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      canvas.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [bedRef])

  const recenter = () => {
    panRef.current = 0
    canvasRef.current?.style.setProperty('--pan', '0')
    setPan(0)
  }

  return { panned: Math.abs(pan) > 0.5, recenter }
}
