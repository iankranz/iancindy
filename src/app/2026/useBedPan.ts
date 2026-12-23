'use client'

import { useEffect, useRef, useState } from 'react'
import { PINCH_EVENT } from './useBedDrag'

/**
 * The page doesn't scroll: it's a canvas you pan and zoom. The heading and
 * the bed sit in one fixed-width canvas (1200px, or 400px on phones; set in CSS) that is moved
 * with --px / --py and scaled with --s on <main>. Nothing is saved.
 *
 * - Drag any empty spot, or use a trackpad / mouse wheel, to pan.
 * - Pinch with two fingers, pinch on a trackpad, or ctrl + wheel to zoom.
 * - It starts fitted to the screen's width; Recenter goes back there.
 * - You can't pan or zoom out past what's on the canvas: the furthest out
 *   shows everything, and the edges stop at the outermost object or bit
 *   of wire (plus 10% room on each side on big screens).
 */

const SLOP_PX = 8
const MAX_S = 2.5
const GLIDE_MS = 450
/** Room left around the outermost things, in screen pixels */
const MARGIN = 16
/** Big screens: extra room past the outermost things, as a share of their size per side */
const DESKTOP_ROOM = 0.1
// Things that handle their own taps and drags
const IGNORE = '[data-drag], [data-no-pan], button, a, input, textarea, dialog'
// Things a pinch shouldn't start from
const NO_PINCH = '[data-no-pan], input, textarea, dialog'

type View = { x: number; y: number; s: number }
type Pt = { x: number; y: number }

/** Fitted to the width (never bigger than designed) and centred. */
/** The visible area: the page box (the whole screen, or the editor's phone frame). */
function screenOf(canvas: HTMLElement) {
  const page = canvas.parentElement ?? document.documentElement
  return { w: page.clientWidth, h: page.clientHeight }
}

function homeView(canvas: HTMLElement): View {
  const { w } = screenOf(canvas)
  const cw = canvas.offsetWidth
  const s = Math.min(1, w / cw)
  return { x: (w - cw * s) / 2, y: 0, s }
}

export function useBedPan(canvasRef: React.RefObject<HTMLElement | null>) {
  const [moved, setMoved] = useState(false)
  const viewRef = useRef<View>({ x: 0, y: 0, s: 1 })
  const api = useRef<{ recenter: () => void } | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const page = canvas?.closest('main')
    if (!canvas || !page) return

    /**
     * Everything on the canvas, in canvas pixels. Objects and the light
     * strand can sit past the canvas's edges (to be found by panning), so
     * the pannable area grows to take them in. Measured when a gesture
     * starts, not on every move.
     */
    let box = { l: 0, t: 0, r: canvas.offsetWidth, b: canvas.offsetHeight }
    const measure = () => {
      const c = canvas.getBoundingClientRect()
      // The canvas's own on-screen scale, whatever the view says
      const s = c.width / canvas.offsetWidth || 1
      box = { l: 0, t: 0, r: canvas.offsetWidth, b: canvas.offsetHeight }
      canvas.querySelectorAll<HTMLElement | SVGElement>('[data-drag], svg path').forEach((el) => {
        const e = el.getBoundingClientRect()
        if (!e.width && !e.height) return
        box.l = Math.min(box.l, (e.left - c.left) / s)
        box.t = Math.min(box.t, (e.top - c.top) / s)
        box.r = Math.max(box.r, (e.right - c.left) / s)
        box.b = Math.max(box.b, (e.bottom - c.top) / s)
      })
      // Big screens get breathing room: 20% more across and down (10% each side)
      if (canvas.offsetWidth >= 700) {
        const padX = (box.r - box.l) * DESKTOP_ROOM
        const padY = (box.b - box.t) * DESKTOP_ROOM
        box = { l: box.l - padX, t: box.t - padY, r: box.r + padX, b: box.b + padY }
      }
    }

    // Smallest zoom shows everything
    const minScale = () => {
      const { w, h } = screenOf(canvas)
      const m = 2 * MARGIN
      return Math.min(homeView(canvas).s, (w - m) / (box.r - box.l), (h - m) / (box.b - box.t))
    }

    /**
     * Keep the screen's edges from going past what's on the canvas. Where
     * everything already fits across (or down), it can slide about as long
     * as none of it goes off screen.
     */
    const fit = (pos: number, screen: number, lo: number, hi: number, s: number, home: number | null) => {
      const a = MARGIN - lo * s
      const b = screen - MARGIN - hi * s
      // The starting view is always allowed, even if it's off-centre on the content
      const ends = home === null ? [a, b] : [a, b, home]
      return Math.min(Math.max(...ends), Math.max(Math.min(...ends), pos))
    }

    const clamp = (v: View): View => {
      const { w, h } = screenOf(canvas)
      const s = Math.min(MAX_S, Math.max(minScale(), v.s))
      const home = homeView(canvas)
      // At the starting zoom, the starting spot is always in bounds
      const at = Math.abs(s - home.s) < 0.001
      return {
        s,
        x: fit(v.x, w, box.l, box.r, s, at ? home.x : null),
        y: fit(v.y, h, box.t, box.b, s, at ? home.y : null),
      }
    }
    const isHome = (v: View) => {
      const home = homeView(canvas)
      const fits = canvas.offsetHeight * home.s <= screenOf(canvas).h
      return (
        Math.abs(v.s - home.s) < 0.01 &&
        Math.abs(v.x - home.x) < 4 &&
        // On a tall screen reading down the canvas is normal, so only count it when it all fits
        (!fits || Math.abs(v.y - home.y) < 4)
      )
    }
    const apply = (v: View) => {
      viewRef.current = clamp(v)
      page.style.setProperty('--px', `${viewRef.current.x.toFixed(1)}px`)
      page.style.setProperty('--py', `${viewRef.current.y.toFixed(1)}px`)
      page.style.setProperty('--s', viewRef.current.s.toFixed(4))
    }
    const commit = () => setMoved(!isHome(viewRef.current))
    let glideTimer = 0
    const glideTo = (v: View) => {
      page.dataset.glide = 'true'
      apply(v)
      commit()
      window.clearTimeout(glideTimer)
      glideTimer = window.setTimeout(() => delete page.dataset.glide, GLIDE_MS)
    }
    api.current = {
      recenter: () => {
        measure()
        glideTo(homeView(canvas))
      },
    }

    /** Zoom to scale s keeping the canvas point under screen point p still. */
    const zoomAt = (from: View, s: number, screenP: Pt, screenTo: Pt = screenP) => {
      // Pointer positions are on the screen; the view is relative to the page box
      const box = page.getBoundingClientRect()
      const p = { x: screenP.x - box.left, y: screenP.y - box.top }
      const to = { x: screenTo.x - box.left, y: screenTo.y - box.top }
      const cs = Math.min(MAX_S, Math.max(minScale(), s))
      const cx = (p.x - from.x) / from.s
      const cy = (p.y - from.y) / from.s
      apply({ s: cs, x: to.x - cx * cs, y: to.y - cy * cs })
    }

    measure()
    apply(homeView(canvas))

    // ----- Pointers: one finger pans, two pinch -----
    const pts = new Map<number, Pt>()
    let pan: { id: number; start: Pt; base: View; panning: boolean } | null = null
    let pinch: { d0: number; m0: Pt; base: View } | null = null
    const mid = () => {
      const [a, b] = [...pts.values()]
      return { m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }
    }

    const down = (e: PointerEvent) => {
      const t = e.target as HTMLElement
      if (t.closest(NO_PINCH)) return
      if (!pts.size) measure()
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pts.size === 2) {
        const { m, d } = mid()
        pinch = { d0: d, m0: m, base: viewRef.current }
        pan = null
        window.dispatchEvent(new Event(PINCH_EVENT))
        return
      }
      if (pts.size === 1 && e.button === 0 && !t.closest(IGNORE)) {
        pan = { id: e.pointerId, start: { x: e.clientX, y: e.clientY }, base: viewRef.current, panning: false }
      }
    }
    const move = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pinch && pts.size >= 2) {
        const { m, d } = mid()
        zoomAt(pinch.base, (pinch.base.s * d) / pinch.d0, pinch.m0, m)
        return
      }
      if (!pan || pan.id !== e.pointerId) return
      const mx = e.clientX - pan.start.x
      const my = e.clientY - pan.start.y
      if (!pan.panning) {
        if (Math.hypot(mx, my) < SLOP_PX) return
        pan.panning = true
      }
      apply({ ...pan.base, x: pan.base.x + mx, y: pan.base.y + my })
    }
    const up = (e: PointerEvent) => {
      if (!pts.delete(e.pointerId)) return
      if (pinch && pts.size < 2) {
        pinch = null
        commit()
        // The finger still down carries on as a pan
        const [[id, p] = []] = [...pts.entries()]
        if (id !== undefined && p) pan = { id, start: p, base: viewRef.current, panning: true }
        return
      }
      if (pan?.id === e.pointerId) {
        if (pan.panning) commit()
        pan = null
      }
    }

    // ----- Wheel: scroll pans, ctrl + wheel (and trackpad pinch) zooms -----
    let wheelTimer = 0
    const wheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest('dialog, [data-no-pan]')) return
      e.preventDefault()
      if (!wheelTimer) measure()
      const v = viewRef.current
      if (e.ctrlKey) {
        // Trackpad pinches send small steps; a mouse wheel notch is capped so it doesn't leap
        const step = Math.max(-20, Math.min(20, e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY))
        zoomAt(v, v.s * Math.exp(-step * 0.01), { x: e.clientX, y: e.clientY })
      } else {
        apply({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY })
      }
      window.clearTimeout(wheelTimer)
      wheelTimer = window.setTimeout(() => {
        wheelTimer = 0
        commit()
      }, 120)
    }

    // ----- Safari's own trackpad pinch -----
    let gestureBase: View | null = null
    type GestureEvent = UIEvent & { scale: number; clientX: number; clientY: number }
    const gStart = (e: Event) => {
      e.preventDefault()
      measure()
      gestureBase = viewRef.current
    }
    const gChange = (e: Event) => {
      e.preventDefault()
      const g = e as GestureEvent
      if (gestureBase) zoomAt(gestureBase, gestureBase.s * g.scale, { x: g.clientX, y: g.clientY })
    }
    const gEnd = (e: Event) => {
      e.preventDefault()
      gestureBase = null
      commit()
    }

    // A new window size gets a fresh view (e.g. turning a phone)
    let lastW = window.innerWidth
    const resize = () => {
      if (window.innerWidth === lastW) {
        apply(viewRef.current)
        return
      }
      lastW = window.innerWidth
      measure()
      apply(homeView(canvas))
      commit()
    }

    page.addEventListener('pointerdown', down)
    page.addEventListener('wheel', wheel, { passive: false })
    page.addEventListener('gesturestart', gStart)
    page.addEventListener('gesturechange', gChange)
    page.addEventListener('gestureend', gEnd)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('resize', resize)
    return () => {
      page.removeEventListener('pointerdown', down)
      page.removeEventListener('wheel', wheel)
      page.removeEventListener('gesturestart', gStart)
      page.removeEventListener('gesturechange', gChange)
      page.removeEventListener('gestureend', gEnd)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('resize', resize)
      window.clearTimeout(wheelTimer)
      window.clearTimeout(glideTimer)
      api.current = null
    }
  }, [canvasRef])

  /** Glide back to the starting view. */
  const recenter = () => api.current?.recenter()

  return { moved, recenter }
}
