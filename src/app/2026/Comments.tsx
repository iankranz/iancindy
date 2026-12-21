'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { isComments, MAX_NAME, MAX_TEXT, type Comment } from './comments'
import styles from './page.module.css'

/**
 * Comments under a chapter, shared by everyone. Anyone can leave one with
 * a name; this browser remembers the name and a token for each comment it
 * wrote, so the writer can delete their own. /2026#admin=<COMMENTS_ADMIN_KEY>
 * (once, on any device) lets us delete any comment from that browser.
 */

const NAME_KEY = 'holiday2026:comment-name'
const TOKENS_KEY = 'holiday2026:comment-tokens'
const ADMIN_KEY = 'holiday2026:admin-key'
const POLL_MS = 8000

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Blocked storage: it just won't remember after a reload
  }
}

const ago = (at: number, now: number) => {
  const s = Math.max(0, (now - at) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`
  return new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export default function Comments({ chapter }: { chapter: string }) {
  const [all, setAll] = useState<Record<string, Comment[]>>({})
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [tokens, setTokens] = useState<Record<string, string>>({})
  const [adminKey, setAdminKey] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(0)
  const pending = useRef(0)

  // Remember the name, our tokens, and an admin key passed in the URL
  useEffect(() => {
    setName(read(NAME_KEY, ''))
    setTokens(read(TOKENS_KEY, {}))
    const m = window.location.hash.match(/^#admin=(.+)$/)
    if (m) {
      write(ADMIN_KEY, decodeURIComponent(m[1]))
      history.replaceState(null, '', window.location.pathname)
    }
    setAdminKey(read<string | null>(ADMIN_KEY, null))
  }, [])

  const refresh = useCallback(async () => {
    if (document.hidden || pending.current) return
    try {
      const res = await fetch('/api/comments', { cache: 'no-store' })
      const data = await res.json()
      if (!pending.current && isComments(data)) setAll(data)
      setNow(Date.now())
    } catch {
      // Try again next time
    }
  }, [])

  useEffect(() => {
    refresh()
    const timer = window.setInterval(refresh, POLL_MS)
    return () => window.clearInterval(timer)
  }, [chapter, refresh])

  const list = all[chapter] ?? []

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !text.trim() || sending) return
    setSending(true)
    setError(null)
    write(NAME_KEY, name.trim())
    pending.current += 1
    try {
      const res = await fetch('/api/comments', { method: 'POST', body: JSON.stringify({ chapter, name, text }) })
      if (!res.ok) throw new Error(await res.text())
      const data = await res.json()
      const nextTokens = { ...tokens, [data.comment.id]: data.token }
      setTokens(nextTokens)
      write(TOKENS_KEY, nextTokens)
      if (isComments(data.all)) setAll(data.all)
      setNow(Date.now())
      setText('')
    } catch {
      setError('That didn’t send. Try again?')
    } finally {
      pending.current -= 1
      setSending(false)
    }
  }

  const remove = async (c: Comment) => {
    pending.current += 1
    setAll((a) => ({ ...a, [chapter]: (a[chapter] ?? []).filter((x) => x.id !== c.id) }))
    try {
      const res = await fetch('/api/comments', {
        method: 'DELETE',
        body: JSON.stringify({ chapter, id: c.id, token: tokens[c.id], key: adminKey ?? undefined }),
      })
      const data = await res.json()
      if (isComments(data)) setAll(data)
    } catch {
      // The next refresh puts it back if it didn't go
    } finally {
      pending.current -= 1
    }
  }

  return (
    <section className={styles.comments} aria-label="Comments">
      {list.length > 0 && (
        <ul className={styles.commentList}>
          {list.map((c) => (
            <li key={c.id} className={styles.comment}>
              <div className={styles.commentHead}>
                <strong>{c.name}</strong>
                <span>{now ? ago(c.at, now) : ''}</span>
                {(tokens[c.id] || adminKey) && (
                  <button type="button" className={styles.commentDelete} onClick={() => remove(c)}>
                    Delete
                  </button>
                )}
              </div>
              <p>{c.text}</p>
            </li>
          ))}
        </ul>
      )}
      <form className={styles.commentForm} onSubmit={submit}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={MAX_TEXT}
          rows={2}
          placeholder={list.length ? 'Add a comment' : 'Be the first to leave a comment'}
          aria-label="Your comment"
        />
        <div className={styles.commentRow}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={MAX_NAME}
            placeholder="Your name"
            aria-label="Your name"
            autoComplete="given-name"
          />
          <button type="submit" disabled={sending || !name.trim() || !text.trim()}>
            {sending ? 'Posting…' : 'Post'}
          </button>
        </div>
        {error && <p className={styles.commentError}>{error}</p>}
      </form>
    </section>
  )
}
