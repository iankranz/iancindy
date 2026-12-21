'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { ALL_ON, BULB_COLORS, BULB_COUNT, isLights } from './lights'
import { useLayout, type Layout } from './useLayout'
import styles from './page.module.css'

/**
 * A string of C9 bulbs that loops around the whole canvas. Tap a bulb to
 * flip it. Everyone shares one strand: we poll every few seconds, and bulbs
 * someone else flipped give a little flicker.
 *
 * The wire is a smooth curve through hand-placed points, in a 1000 x 1000
 * box stretched over the canvas. Phones get their own route because their
 * canvas is tall and narrow.
 */

const POLL_MS = 3000
const FLICKER_MS = 900

type Pt = [number, number]

const ROUTES: Record<Layout, { aspect: number; points: Pt[] }> = {
  // aspect = canvas height / width, so spacing and tilt come out even
  wide: {
    aspect: 1.38,
    points: [
      [-20, 40], [60, 50], [110, 90], [150, 60], [120, 30], [85, 55], [110, 110],
      [250, 55], [400, 70], [550, 45], [700, 70], [850, 50],
      [940, 70], [985, 110], [960, 150], [920, 120], [950, 90],
      [960, 230], [930, 320],
      [880, 390], [900, 450], [960, 430], [950, 370], [880, 380],
      [760, 470], [600, 440], [450, 420],
      [340, 390], [280, 430], [320, 480], [380, 450], [350, 400],
      [250, 520], [120, 620], [60, 760],
      [160, 900], [380, 960], [600, 930], [800, 975], [1000, 960], [1030, 950],
    ],
  },
  narrow: {
    aspect: 4.9,
    points: [
      [-20, 20], [150, 30], [300, 15], [450, 35], [600, 18], [750, 32], [880, 22],
      [960, 45], [930, 70], [890, 52], [925, 32],
      [900, 110], [700, 160], [400, 170], [150, 200],
      [60, 240], [100, 270], [150, 245], [110, 215], [60, 260],
      [80, 330], [300, 380], [600, 400], [880, 430],
      [950, 470], [910, 500], [860, 475], [900, 445], [960, 500],
      [850, 560], [500, 600], [200, 640], [60, 700],
      [40, 760], [100, 790], [140, 760], [90, 730], [50, 790],
      [150, 860], [450, 900], [750, 930], [950, 980], [1030, 990],
    ],
  },
}

/** Catmull-Rom curve through the points, sampled finely. */
function sample(points: Pt[], steps = 16): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]
    const [p1, p2] = [points[i], points[i + 1]]
    const p3 = points[Math.min(points.length - 1, i + 2)]
    for (let k = 0; k < steps; k++) {
      const t = k / steps
      const t2 = t * t
      const t3 = t2 * t
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])])
    }
  }
  out.push(points[points.length - 1])
  return out
}

/** The wire's path, and bulbs spaced evenly along it (by on-screen length). */
function build(layout: Layout, points: Pt[] = ROUTES[layout].points) {
  const { aspect } = ROUTES[layout]
  const line = sample(points)
  const len = [0]
  for (let i = 1; i < line.length; i++) {
    const dx = line[i][0] - line[i - 1][0]
    const dy = (line[i][1] - line[i - 1][1]) * aspect
    len.push(len[i - 1] + Math.hypot(dx, dy))
  }
  const total = len[len.length - 1]
  const bulbs = Array.from({ length: BULB_COUNT }, (_, b) => {
    const at = ((b + 0.5) / BULB_COUNT) * total
    let i = 1
    while (i < len.length - 1 && len[i] < at) i++
    const [a, c] = [line[i - 1], line[i]]
    const t = (at - len[i - 1]) / (len[i] - len[i - 1] || 1)
    // Bulbs hang down, leaning a little with the wire
    let angle = (Math.atan2((c[1] - a[1]) * aspect, c[0] - a[0]) * 180) / Math.PI
    if (angle > 90) angle -= 180
    if (angle < -90) angle += 180
    // Rounded so the server and the browser print the same numbers
    const r = (n: number) => Math.round(n * 100) / 100
    return {
      x: r(a[0] + (c[0] - a[0]) * t),
      y: r(a[1] + (c[1] - a[1]) * t),
      tilt: r(Math.max(-35, Math.min(35, angle))),
      color: BULB_COLORS[b % BULB_COLORS.length],
    }
  })
  const d = line.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  return { d, bulbs }
}

const STRANDS: Record<Layout, ReturnType<typeof build>> = { wide: build('wide'), narrow: build('narrow') }

// The layout editor keeps a draft of the wire's points per layout here
export const LIGHTS_DRAFT_KEY = 'holiday2026:lights-draft'
export const LIGHTS_RESET_EVENT = 'holiday2026:lights-reset'

/** The draft route for a layout, if the editor has changed it. */
export function lightsDraft(layout: Layout): Pt[] | null {
  try {
    const all = JSON.parse(localStorage.getItem(LIGHTS_DRAFT_KEY) ?? '{}')
    return Array.isArray(all[layout]) ? all[layout] : null
  } catch {
    return null
  }
}

function saveDraft(layout: Layout, points: Pt[] | null) {
  try {
    const all = JSON.parse(localStorage.getItem(LIGHTS_DRAFT_KEY) ?? '{}')
    if (points) all[layout] = points
    else delete all[layout]
    localStorage.setItem(LIGHTS_DRAFT_KEY, JSON.stringify(all))
  } catch {
    // Storage blocked: the edit just won't survive a reload
  }
}

/** Points of the route as text for "Copy layout". */
export function lightsText(layout: Layout) {
  const pts = lightsDraft(layout) ?? ROUTES[layout].points
  return `lights ${layout}: [${pts.map(([x, y]) => `[${Math.round(x)}, ${Math.round(y)}]`).join(', ')}]`
}

export default function StringLights({ editing = false }: { editing?: boolean }) {
  const layout = useLayout()
  const [draft, setDraft] = useState<{ layout: Layout; points: Pt[] } | null>(null)
  const points = editing && draft?.layout === layout ? draft.points : null
  const { d, bulbs: BULBS } = points ? build(layout, points) : STRANDS[layout]

  // In the editor, start from any saved draft
  useEffect(() => {
    if (!editing) return
    const load = () => setDraft({ layout, points: lightsDraft(layout) ?? ROUTES[layout].points })
    load()
    window.addEventListener(LIGHTS_RESET_EVENT, load)
    return () => window.removeEventListener(LIGHTS_RESET_EVENT, load)
  }, [editing, layout])
  const [bulbs, setBulbs] = useState(ALL_ON)
  const [flicker, setFlicker] = useState<Set<number>>(new Set())
  const pending = useRef(0) // our own requests in flight; skip polls meanwhile
  const last = useRef(ALL_ON)

  const take = useCallback((next: string, fromOthers: boolean) => {
    if (fromOthers) {
      const changed = new Set<number>()
      for (let i = 0; i < BULB_COUNT; i++) if (next[i] !== last.current[i]) changed.add(i)
      if (changed.size) {
        setFlicker(changed)
        window.setTimeout(() => setFlicker(new Set()), FLICKER_MS)
      }
    }
    last.current = next
    setBulbs(next)
  }, [])

  useEffect(() => {
    let stop = false
    const poll = async () => {
      if (document.hidden || pending.current) return
      try {
        const res = await fetch('/api/lights', { cache: 'no-store' })
        const data = await res.json()
        if (!stop && !pending.current && isLights(data.bulbs)) take(data.bulbs, true)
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
  }, [take])

  const send = async (body: object, optimistic: string) => {
    take(optimistic, false)
    pending.current += 1
    try {
      const res = await fetch('/api/lights', { method: 'POST', body: JSON.stringify(body) })
      const data = await res.json()
      if (isLights(data.bulbs)) take(data.bulbs, false)
    } catch {
      // Keep what they see; the next poll sets it straight
    } finally {
      pending.current -= 1
    }
  }

  const flip = (i: number) =>
    send({ i }, bulbs.slice(0, i) + (bulbs[i] === '1' ? '0' : '1') + bulbs.slice(i + 1))

  return (
    <div className={styles.strand} data-editing={editing || undefined}>
      <svg className={styles.wire} viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
        <path d={d} />
      </svg>
      {BULBS.map((b, i) => {
        const on = bulbs[i] === '1'
        return (
          <button
            key={i}
            type="button"
            className={styles.bulb}
            data-on={on || undefined}
            data-flicker={flicker.has(i) || undefined}
            style={{ '--bx': `${(b.x / 10).toFixed(3)}%`, '--by': `${(b.y / 10).toFixed(3)}%`, '--tilt': `${b.tilt}deg`, '--c': b.color } as CSSProperties}
            onClick={() => flip(i)}
            aria-pressed={on}
            aria-label={`Bulb ${i + 1}`}
          >
            <span className={styles.socket} />
            <span className={styles.glass} />
          </button>
        )
      })}
      {editing && draft?.layout === layout && (
        <RouteHandles
          points={draft.points}
          onChange={(next) => {
            setDraft({ layout, points: next })
            saveDraft(layout, next)
          }}
        />
      )}
    </div>
  )
}

/**
 * Layout editor only: a dot on every point the wire passes through. Drag a
 * dot to bend the wire, double-click (or double-tap) it to add a point just
 * after it, and tap its × to remove it.
 */
function RouteHandles({ points, onChange }: { points: Pt[]; onChange: (p: Pt[]) => void }) {
  const [picked, setPicked] = useState<number | null>(null)
  const drag = useRef<{ i: number; box: DOMRect } | null>(null)

  const move = (e: React.PointerEvent) => {
    const g = drag.current
    if (!g) return
    const x = ((e.clientX - g.box.left) / g.box.width) * 1000
    const y = ((e.clientY - g.box.top) / g.box.height) * 1000
    onChange(points.map((p, i) => (i === g.i ? [Math.round(x), Math.round(y)] : p)))
  }

  return (
    <>
      {points.map(([x, y], i) => (
        <span
          key={i}
          className={styles.routeHandle}
          data-picked={picked === i || undefined}
          data-drag
          style={{ left: `${x / 10}%`, top: `${y / 10}%` }}
          onPointerDown={(e) => {
            e.stopPropagation()
            const box = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect()
            drag.current = { i, box }
            setPicked(i)
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={move}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onDoubleClick={() => {
            const next = points[i + 1] ?? [points[i][0] + 40, points[i][1]]
            const mid: Pt = [Math.round((points[i][0] + next[0]) / 2), Math.round((points[i][1] + next[1]) / 2)]
            onChange([...points.slice(0, i + 1), mid, ...points.slice(i + 1)])
            setPicked(i + 1)
          }}
        >
          {picked === i && points.length > 2 && (
            <button
              type="button"
              className={styles.routeRemove}
              aria-label="Remove this point"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                onChange(points.filter((_, j) => j !== i))
                setPicked(null)
              }}
            >
              ×
            </button>
          )}
        </span>
      ))}
    </>
  )
}
