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
      [-20, 30], [130, 48], [280, 62], [440, 42], [600, 64], [760, 44], [900, 60],
      [1083, 126], [1083, 290], [910, 361], [896, 507], [1033, 529], [1078, 424], [949, 375],
      [770, 467], [611, 424], [467, 427], [310, 476], [133, 465], [-9, 535], [-136, 448],
      [-239, 470], [-133, 678], [70, 780], [170, 900], [380, 960], [600, 930], [746, 682],
      [967, 719]],
  },
  narrow: {
    aspect: 4.9,
    points: [
      [-516, 28], [-7, -7], [-14, 39], [-258, 47], [-278, -4], [371, -52], [759, 25],
      [1239, 39], [1192, 159], [591, 165], [162, 231], [-468, 258], [-539, 305], [-281, 354],
      [169, 329], [680, 368], [1288, 291], [1505, 355], [1316, 364], [1286, 332], [1605, 349],
      [1452, 455], [793, 501], [-175, 458], [-400, 493], [-203, 545], [265, 533]],
  },
}

/**
 * A smooth curve through the points, worked out at the canvas's real
 * proportions so it doesn't kink when stretched. Centripetal Catmull-Rom
 * (no loops or overshoots between points). We look straight down on a
 * bed, so there's no gravity sag: the wire just lies slack, with a few
 * lazy kinks in it.
 */
function sample(points: Pt[], aspect: number, steps = 24): Pt[] {
  const P = points.map(([x, y]) => [x, y * aspect] as Pt)
  const out: Pt[] = []
  const knot = (a: Pt, b: Pt) => Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])) || 1e-3
  for (let i = 0; i < P.length - 1; i++) {
    const p1 = P[i]
    const p2 = P[i + 1]
    // Mirror the ends so the first and last spans curve too
    const p0 = P[i - 1] ?? [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]]
    const p3 = P[i + 2] ?? [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]]
    const t1 = knot(p0, p1)
    const t2 = t1 + knot(p1, p2)
    const t3 = t2 + knot(p2, p3)
    const lerp = (a: Pt, b: Pt, ta: number, tb: number, t: number): Pt => {
      const u = (t - ta) / (tb - ta)
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
    }
    for (let k = 0; k < steps; k++) {
      const t = t1 + ((t2 - t1) * k) / steps
      const a1 = lerp(p0, p1, 0, t1, t)
      const a2 = lerp(p1, p2, t1, t2, t)
      const a3 = lerp(p2, p3, t2, t3, t)
      const b1 = lerp(a1, a2, 0, t2, t)
      const b2 = lerp(a2, a3, t1, t3, t)
      const c = lerp(b1, b2, t1, t2, t)
      out.push(c)
    }
  }
  const last = points[points.length - 1]
  out.push([last[0], last[1] * aspect])
  return slack(out).map(([x, y]) => [x, y / aspect] as Pt)
}

/**
 * A loose cord on fabric never lies perfectly smooth. Nudge it sideways
 * by a few units along its length, with two out-of-step waves so the
 * kinks don't repeat. Always the same, so server and browser agree.
 */
function slack(line: Pt[]): Pt[] {
  let s = 0
  return line.map((p, i) => {
    const a = line[Math.max(0, i - 1)]
    const b = line[Math.min(line.length - 1, i + 1)]
    if (i) s += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1])
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const n = Math.hypot(dx, dy) || 1
    const off = 3.5 * Math.sin(s / 37) + 2 * Math.sin(s / 14.5 + 1.3) + Math.sin(s / 6.1 + 4)
    return [p[0] - (dy / n) * off, p[1] + (dx / n) * off]
  })
}

// Which side of the wire each bulb flops to, and how far off square it lies
const FLOP = [1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0]
const JITTER = [12, -18, 5, -25, 20, -8, 28, -14, 0, 16, -22, 9, -4, 24, -12]

/** The wire's path, and bulbs spaced evenly along it (by on-screen length). */
function build(layout: Layout, points: Pt[] = ROUTES[layout].points) {
  const { aspect } = ROUTES[layout]
  const line = sample(points, aspect)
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
    // Lying flat, each bulb sticks out sideways from the wire, flopped to
    // one side or the other and never quite square
    const angle = (Math.atan2((c[1] - a[1]) * aspect, c[0] - a[0]) * 180) / Math.PI
    const side = FLOP[b % FLOP.length]
    const jitter = JITTER[b % JITTER.length]
    // Rounded so the server and the browser print the same numbers
    const r = (n: number) => Math.round(n * 100) / 100
    return {
      x: r(a[0] + (c[0] - a[0]) * t),
      y: r(a[1] + (c[1] - a[1]) * t),
      tilt: r(angle + (side ? 0 : 180) + jitter),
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

export function saveDraft(layout: Layout, points: Pt[] | null) {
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

  const place = (b: (typeof BULBS)[number]) =>
    ({ '--bx': `${(b.x / 10).toFixed(3)}%`, '--by': `${(b.y / 10).toFixed(3)}%`, '--tilt': `${b.tilt}deg`, '--c': b.color }) as CSSProperties

  return (
    <>
    <div className={styles.strand} data-editing={editing || undefined}>
      <svg className={styles.wire} viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
        <path d={d} />
      </svg>
      {BULBS.map((b, i) => (
        <span
          key={i}
          className={styles.bulb}
          data-on={bulbs[i] === '1' || undefined}
          data-flicker={flicker.has(i) || undefined}
          style={place(b)}
          aria-hidden="true"
        >
          <span className={styles.socket} />
          <span className={styles.glass} />
        </span>
      ))}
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
    {/*
      The bulbs sit under the objects, but their tap targets sit above them,
      so a bulb peeking out from under a book still works.
    */}
    <div className={styles.strandHits}>
      {BULBS.map((b, i) => (
        <button
          key={i}
          type="button"
          className={styles.bulbHit}
          style={place(b)}
          onClick={() => flip(i)}
          aria-pressed={bulbs[i] === '1'}
          aria-label={`Bulb ${i + 1}`}
        />
      ))}
    </div>
    </>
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
