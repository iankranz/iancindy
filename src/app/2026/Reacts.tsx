'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { firstEmoji, isReacts, PRESETS, QUICK_PICKS, type Reacts as Counts } from './reacts'
import styles from './page.module.css'

/**
 * A row of emoji under a chapter. Counts are shared by everyone; tapping
 * one adds yours (with a little pop), tapping it again takes it back.
 * A chapter nobody has reacted to shows a few suggestions; after the first
 * reaction the row shows only what people used, and the + button adds any
 * other emoji (quick picks, or type one in) for everyone. This browser remembers which ones are its own.
 */

const MINE_KEY = 'holiday2026:my-reacts'
const POLL_MS = 8000

type Emoji = string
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
  const [picking, setPicking] = useState(false)
  const [typed, setTyped] = useState('')
  const [full, setFull] = useState(false)
  const pending = useRef(0)
  const popKey = useRef(0)
  const plusRef = useRef<HTMLButtonElement>(null)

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
      if (res.status === 409) {
        setFull(true)
        refresh()
        return
      }
      const data = await res.json()
      if (isReacts(data)) setCounts(data)
    } catch {
      // Keep what they see; the next refresh sets it straight
    } finally {
      pending.current -= 1
    }
  }

  const mineHere = mine[chapter] ?? []
  const here = counts[chapter] ?? {}
  // Once anyone has reacted, the row is just the emoji people used (most used first,
  // then any of ours still on the way). Until then, the presets are suggestions.
  const used = Object.keys(here)
    .filter((e) => (here[e] ?? 0) > 0)
    .sort((a, b) => (here[b] ?? 0) - (here[a] ?? 0))
  const onTheWay = mineHere.filter((e) => !used.includes(e))
  const row = used.length || onTheWay.length ? [...used, ...onTheWay] : PRESETS

  /** From the picker: add it (or just close if it's already ours). */
  const pick = (e: Emoji) => {
    setPicking(false)
    setTyped('')
    setFull(false)
    if (mineHere.includes(e)) return
    const b = plusRef.current
    toggle(e, b ? b.offsetLeft + b.offsetWidth / 2 : 0)
  }
  const typedEmoji = firstEmoji(typed)

  return (
    <div className={styles.reacts} role="group" aria-label="React to this chapter">
      {row.map((e) => {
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
      <button
        ref={plusRef}
        type="button"
        className={styles.react}
        aria-expanded={picking}
        aria-label="Add another emoji"
        onClick={() => setPicking((p) => !p)}
      >
        <span className={styles.reactPlus} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20">
            <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M8.5 14.5c1 1.3 2.1 2 3.5 2s2.5-.7 3.5-2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="9.2" cy="10" r="1.2" fill="currentColor" />
            <circle cx="14.8" cy="10" r="1.2" fill="currentColor" />
          </svg>
          +
        </span>
      </button>
      {picking && (
        <div className={styles.picker}>
          <div className={styles.pickerGrid}>
            {QUICK_PICKS.map((e) => (
              <button key={e} type="button" onClick={() => pick(e)} aria-label={e}>
                {e}
              </button>
            ))}
          </div>
          <form
            className={styles.pickerType}
            onSubmit={(ev) => {
              ev.preventDefault()
              if (typedEmoji) pick(typedEmoji)
            }}
          >
            <input
              value={typed}
              onChange={(ev) => setTyped(ev.target.value)}
              placeholder="or type any emoji"
              aria-label="Type any emoji"
              enterKeyHint="send"
              autoComplete="off"
            />
            <button type="submit" disabled={!typedEmoji}>
              {typedEmoji ?? 'Add'}
            </button>
          </form>
        </div>
      )}
      {full && <p className={styles.reactNote}>This chapter has all the emoji it can hold. Pick one that’s already here.</p>}
      {pops.map((p) => (
        <span key={p.key} className={styles.reactPop} style={{ left: p.x }} aria-hidden="true">
          {p.emoji}
        </span>
      ))}
    </div>
  )
}
