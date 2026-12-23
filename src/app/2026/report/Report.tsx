'use client'

import { useCallback, useEffect, useState } from 'react'
import { CHAPTERS } from '../chapters'
import { isComments, type Comment } from '../comments'
import { isReacts, type Reacts } from '../reacts'
import styles from './report.module.css'

/**
 * Every react and comment on the 2026 card, grouped by chapter, plus the
 * latest comments across the whole card. Reads the same public endpoints the
 * card does and refreshes itself. A browser that has opened
 * /2026#admin=<COMMENTS_ADMIN_KEY> can delete comments from here.
 *
 * Reacts are stored as counts only, so there's no who or when for them.
 */

const ADMIN_KEY = 'holiday2026:admin-key'
const POLL_MS = 30000

type Sort = 'card' | 'activity'

const when = (at: number) =>
  new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

const ago = (at: number, now: number) => {
  const s = Math.max(0, (now - at) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

const sum = (counts: Record<string, number> = {}) => Object.values(counts).reduce((a, b) => a + b, 0)

export default function Report() {
  const [reacts, setReacts] = useState<Reacts>({})
  const [comments, setComments] = useState<Record<string, Comment[]>>({})
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)
  const [now, setNow] = useState(0)
  const [sort, setSort] = useState<Sort>('activity')
  const [adminKey, setAdminKey] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (document.hidden) return
    try {
      const [rRes, cRes] = await Promise.all([
        fetch('/api/reacts', { cache: 'no-store' }),
        fetch('/api/comments', { cache: 'no-store' }),
      ])
      const [r, c] = await Promise.all([rRes.json(), cRes.json()])
      if (isReacts(r)) setReacts(r)
      if (isComments(c)) setComments(c)
      setError(false)
      setLoaded(true)
      setNow(Date.now())
    } catch {
      setError(true)
    }
  }, [])

  // An admin key passed in the URL (or saved earlier by the card) turns on Delete
  useEffect(() => {
    const m = window.location.hash.match(/^#admin=(.+)$/)
    let key: string | null = null
    try {
      if (m) {
        localStorage.setItem(ADMIN_KEY, JSON.stringify(decodeURIComponent(m[1])))
        history.replaceState(null, '', window.location.pathname)
      }
      const raw = localStorage.getItem(ADMIN_KEY)
      key = raw ? (JSON.parse(raw) as string) : null
    } catch {
      // No storage: view only
    }
    const t = setTimeout(() => setAdminKey(key), 0)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const first = setTimeout(refresh, 0)
    const t = setInterval(refresh, POLL_MS)
    const onShow = () => refresh()
    document.addEventListener('visibilitychange', onShow)
    return () => {
      clearTimeout(first)
      clearInterval(t)
      document.removeEventListener('visibilitychange', onShow)
    }
  }, [refresh])

  const remove = async (chapter: string, c: Comment) => {
    if (!adminKey || !confirm(`Delete ${c.name}’s comment?`)) return
    const res = await fetch('/api/comments', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chapter, id: c.id, key: adminKey }),
    })
    if (res.ok) {
      const data = await res.json()
      if (isComments(data)) setComments(data)
    } else alert(res.status === 403 ? 'The saved admin key was refused.' : 'Couldn’t delete it. Try again?')
  }

  const rows = CHAPTERS.map((ch, i) => {
    const list = [...(comments[ch.id] ?? [])].sort((a, b) => b.at - a.at)
    const counts = Object.entries(reacts[ch.id] ?? {}).sort((a, b) => b[1] - a[1])
    return { ch, i, list, counts, reactTotal: sum(reacts[ch.id]), last: list[0]?.at ?? 0 }
  })
  if (sort === 'activity') {
    rows.sort((a, b) => b.last - a.last || b.reactTotal + b.list.length - (a.reactTotal + a.list.length) || a.i - b.i)
  }

  const titleOf = Object.fromEntries(CHAPTERS.map((c) => [c.id, c.title]))
  const latest = Object.entries(comments)
    .flatMap(([chapter, list]) => list.map((c) => ({ chapter, c })))
    .sort((a, b) => b.c.at - a.c.at)
    .slice(0, 8)
  const totalReacts = rows.reduce((a, r) => a + r.reactTotal, 0)
  const totalComments = rows.reduce((a, r) => a + r.list.length, 0)
  const people = new Set(Object.values(comments).flat().map((c) => c.name.trim().toLowerCase())).size

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>2026 reacts &amp; comments</h1>
        <p className={styles.sub}>
          {loaded ? `Updated ${now ? when(now) : ''} · refreshes every 30s` : error ? 'Couldn’t load. Retrying…' : 'Loading…'}
          {adminKey && ' · you can delete comments here'}
        </p>
      </header>

      <section className={styles.stats}>
        <div>
          <b>{totalReacts}</b>reacts
        </div>
        <div>
          <b>{totalComments}</b>comments
        </div>
        <div>
          <b>{people}</b>people commenting
        </div>
      </section>

      {latest.length > 0 && (
        <section className={styles.latest}>
          <h2>Latest comments</h2>
          <ul>
            {latest.map(({ chapter, c }) => (
              <li key={c.id}>
                <span className={styles.meta}>
                  <b>{c.name}</b> on <a href={`#${chapter}`}>{titleOf[chapter] ?? chapter}</a> · {ago(c.at, now)}
                </span>
                <span className={styles.text}>{c.text}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className={styles.sortBar}>
        Sort:
        <button aria-pressed={sort === 'activity'} onClick={() => setSort('activity')}>
          Latest activity
        </button>
        <button aria-pressed={sort === 'card'} onClick={() => setSort('card')}>
          Card order
        </button>
      </div>

      <section className={styles.chapters}>
        {rows.map(({ ch, list, counts, reactTotal }) => (
          <article key={ch.id} id={ch.id} className={styles.chapter}>
            <div className={styles.chapterHead}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ch.object.src} alt="" className={styles.thumb} />
              <div>
                <h3>{ch.title}</h3>
                <p className={styles.meta}>
                  {reactTotal} react{reactTotal === 1 ? '' : 's'} · {list.length} comment{list.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            {counts.length > 0 && (
              <ul className={styles.reacts}>
                {counts.map(([emoji, n]) => (
                  <li key={emoji}>
                    {emoji} <b>{n}</b>
                  </li>
                ))}
              </ul>
            )}

            {list.length > 0 ? (
              <ul className={styles.comments}>
                {list.map((c) => (
                  <li key={c.id}>
                    <span className={styles.meta}>
                      <b>{c.name}</b> · <span title={when(c.at)}>{ago(c.at, now)}</span>
                      {adminKey && (
                        <button className={styles.delete} onClick={() => remove(ch.id, c)}>
                          Delete
                        </button>
                      )}
                    </span>
                    <span className={styles.text}>{c.text}</span>
                  </li>
                ))}
              </ul>
            ) : (
              counts.length === 0 && <p className={styles.empty}>Nothing yet</p>
            )}
          </article>
        ))}
      </section>
    </main>
  )
}
