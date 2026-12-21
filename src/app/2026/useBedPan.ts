'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * The page doesn't scroll: it's a canvas. Dragging any empty spot (or a
 * trackpad / mouse wheel) slides the heading and the bed together in any
 * direction, so everything, including things dragged off screen, can be
 * reached. The offset lives in --px / --py (pixels) on the page and isn't
 * saved.
 */

const SLOP_PX = 8
// Things that handle their own taps and drags
const IGNORE = '[data-drag], [data-no-pan], button, a, input, textarea, dialog'

type Pan = { x: number; y: number }
type Active = { pointerId: number; startX: number; startY: number; base: Pan; panning: boolean }

export function useBedPan(bedRef: React.RefObject<HTMLElement | null>) {
  const [pan, setPan] = useState<Pan>({ x: 0, y: 0 })
  const panRef = useRef<Pan>({ x: 0, y: 0 })
  const canvasRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const canvas = bedRef.current?.closest('main')
    const bed = bedRef.current
    if (!canvas || !bed) return
    canvasRef.current = canvas
    let active: Active | null = null

    // Keep at least half a screen of the canvas in view
    const clamp = (p: Pan): Pan => {
      const w = window.innerWidth
      const h = window.innerHeight
      const bottom = bed.getBoundingClientRect().bottom - panRef.current.y // canvas bottom at y = 0
      return {
        x: Math.min(w * 0.7, Math.max(-w * 0.7, p.x)),
        y: Math.min(h * 0.5, Math.max(Math.min(0, h * 0.5 - bottom), p.y)),
      }
    }
    const apply = (p: Pan) => {
      panRef.current = clamp(p)
      canvas.style.setProperty('--px', `${panRef.current.x.toFixed(1)}px`)
      canvas.style.setProperty('--py', `${panRef.current.y.toFixed(1)}px`)
    }
    const commit = () => setPan({ ...panRef.current })

    const down = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest(IGNORE)) return
      active = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, base: panRef.current, panning: false }
    }
    const move = (e: PointerEvent) => {
      if (!active || active.pointerId !== e.pointerId) return
      const mx = e.clientX - active.startX
      const my = e.clientY - active.startY
      if (!active.panning) {
        if (Math.hypot(mx, my) < SLOP_PX) return
        active.panning = true
      }
      apply({ x: active.base.x + mx, y: active.base.y + my })
    }
    const up = () => {
      if (active?.panning) commit()
      active = null
    }
    let wheelTimer = 0
    const wheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest('dialog, [data-no-pan]')) return
      e.preventDefault()
      apply({ x: panRef.current.x - e.deltaX, y: panRef.current.y - e.deltaY })
      window.clearTimeout(wheelTimer)
      wheelTimer = window.setTimeout(commit, 120)
    }

    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('wheel', wheel)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.clearTimeout(wheelTimer)
    }
  }, [bedRef])

  const recenter = () => {
    panRef.current = { x: 0, y: 0 }
    canvasRef.current?.style.setProperty('--px', '0px')
    canvasRef.current?.style.setProperty('--py', '0px')
    setPan({ x: 0, y: 0 })
  }

  // Scrolling down to read is normal on a canvas, so only sideways counts as "moved"
  return { panned: Math.abs(pan.x) > 4, recenter }
}
