'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { ALL_ON, BULB_COLORS, BULB_COUNT, isLights } from './lights'
import styles from './page.module.css'

/**
 * A strand of C9 bulbs over the heading. Tap a bulb to flip it, or the switch
 * at the end for the whole strand. Everyone shares one strand: we poll every
 * few seconds, and bulbs someone else flipped give a little flicker.
 */

const POLL_MS = 3000
const FLICKER_MS = 900

// Where each bulb hangs, in % of the strand box. The wire dips between hooks.
const HOOKS = [0, 50, 100]
function sagY(x: number) {
  // Two swags, deepest halfway between hooks
  const seg = x < 50 ? x / 50 : (x - 50) / 50
  return 18 + Math.sin(seg * Math.PI) * 46
}
const BULBS = Array.from({ length: BULB_COUNT }, (_, i) => {
  const x = 3 + (i * 94) / (BULB_COUNT - 1)
  const slope = (sagY(x + 0.5) - sagY(x - 0.5)) * 0.9
  return { x, y: sagY(x), tilt: slope * 4 + (i % 2 ? 5 : -5), color: BULB_COLORS[i % BULB_COLORS.length] }
})
const WIRE = Array.from({ length: 101 }, (_, x) => `${x === 0 ? 'M' : 'L'}${x} ${sagY(x).toFixed(2)}`).join(' ')

export default function StringLights() {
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
  const anyOn = bulbs.includes('1')
  const flipAll = () => send({ all: !anyOn }, (anyOn ? '0' : '1').repeat(BULB_COUNT))

  return (
    <div className={styles.strand} data-no-pan>
      <svg className={styles.wire} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={WIRE} />
        <path d={WIRE} transform="translate(0 1.2)" />
        {HOOKS.map((x) => (
          <circle key={x} cx={x} cy={sagY(x)} r="1.2" />
        ))}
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
            style={{ '--bx': `${b.x}%`, '--by': `${b.y}%`, '--tilt': `${b.tilt}deg`, '--c': b.color } as CSSProperties}
            onClick={() => flip(i)}
            aria-pressed={on}
            aria-label={`Bulb ${i + 1}`}
          >
            <span className={styles.socket} />
            <span className={styles.glass} />
          </button>
        )
      })}
      <button
        type="button"
        className={styles.lightSwitch}
        data-on={anyOn || undefined}
        onClick={flipAll}
        aria-pressed={anyOn}
        aria-label={anyOn ? 'Turn all the lights off' : 'Turn all the lights on'}
      >
        <span />
      </button>
    </div>
  )
}
