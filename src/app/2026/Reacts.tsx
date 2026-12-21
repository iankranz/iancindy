'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { EMOJIS, isReacts, type Emoji, type Reacts as Counts } from './reacts'
import styles from './page.module.css'

/**
 * A row of emoji under a chapter. Counts are shared by everyone; tapping
 * one adds yours (with a little pop), tapping it again takes it back.
 * This browser remembers which ones are its own.
 */

const MINE_KEY = 'holiday2026:my-reacts'
const POLL_MS = 8000

type Mine = Record<string, Emoji[]>

function loadMine(): Mine {
  try {
    return JSON.parse(localStorage.getItem(MINE_KEY) ?? '{}')
  } catch {
    return {}
  }
}

export default function Reacts({ chapter }: { chapter: string }) {
  const [counts, setCounts] = useState<Counts>({})
  const [mine, setMine] = useState<Mine>({})
  const [pops, setPops] = useState<{ key: number; emoji: Emoji; x: number }[]>([])
  const pending = useRef(0)
  const popKey = useRef(0)

  useEffect(() => {
    setMine(loadMine())
  }, [])

  const refresh = useCallback(async () => {
    if (document.hidden || pending.current) return
    try {
      const res = await fetch('/api/reacts', { cache: 'no-store' })
      const data = await res.json()
      if (!pending.current && isReacts(data)) setCounts(data)
    } catch {
      // Try again next time
    }
  }, [])

  // Fresh counts whenever a chapter opens, and every so often while it's open
  useEffect(() => {
    refresh()
    const timer = window.setInterval(refresh, POLL_MS)
    return () => window.clearInterval(timer)
  }, [chapter, refresh])

  const toggle = async (emoji: Emoji, x: number) => {
    const had = (mine[chapter] ?? []).includes(emoji)
    const nextMine = {
      ...mine,
      [chapter]: had ? mine[chapter].filter((e) => e !== emoji) : [...(mine[chapter] ?? []), emoji],
    }
    setMine(nextMine)
    try {
      localStorage.setItem(MINE_KEY, JSON.stringify(nextMine))
    } catch {
      // Blocked storage: it just won't remember after a reload
    }
    setCounts((c) => ({
      ...c,
      [chapter]: { ...c[chapter], [emoji]: Math.max(0, (c[chapter]?.[emoji] ?? 0) + (had ? -1 : 1)) },
    }))
    if (!had) {
      const key = ++popKey.current
      setPops((p) => [...p, { key, emoji, x }])
      window.setTimeout(() => setPops((p) => p.filter((q) => q.key !== key)), 1100)
      navigator.vibrate?.(8)
    }
    pending.current += 1
    try {
      const res = await fetch('/api/reacts', {
        method: 'POST',
        body: JSON.stringify({ chapter, emoji, on: !had }),
      })
      const data = await res.json()
      if (isReacts(data)) setCounts(data)
    } catch {
      // Keep what they see; the next refresh sets it straight
    } finally {
      pending.current -= 1
    }
  }

  return (
    <div className={styles.reacts} role="group" aria-label="React to this chapter">
      {EMOJIS.map((e) => {
        const n = counts[chapter]?.[e] ?? 0
        const on = (mine[chapter] ?? []).includes(e)
        return (
          <button
            key={e}
            type="button"
            className={styles.react}
            aria-pressed={on}
            aria-label={`${e} ${n}`}
            onClick={(ev) => {
              const r = ev.currentTarget
              toggle(e, r.offsetLeft + r.offsetWidth / 2)
            }}
          >
            <span className={styles.reactEmoji}>{e}</span>
            {n > 0 && <span className={styles.reactCount}>{n}</span>}
          </button>
        )
      })}
      {pops.map((p) => (
        <span key={p.key} className={styles.reactPop} style={{ left: p.x }} aria-hidden="true">
          {p.emoji}
        </span>
      ))}
    </div>
  )
}
