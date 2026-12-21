import { getStore } from '@netlify/blobs'

/**
 * One shared JSON document in Netlify Blobs, safe for many visitors at once:
 * `update` reads, changes and writes back only if nobody else wrote in
 * between (an etag check), retrying a few times if they did.
 *
 * Outside Netlify (local dev) an in-memory copy stands in.
 */
export interface Doc<T> {
  get(): Promise<T>
  update(change: (now: T) => T): Promise<T>
}

const TRIES = 6

export function sharedDoc<T>(storeName: string, key: string, empty: () => T, valid: (v: unknown) => v is T): Doc<T> {
  try {
    const s = getStore({ name: storeName, consistency: 'strong' })
    const read = async () => {
      const r = await s.getWithMetadata(key, { type: 'json' })
      return { value: r && valid(r.data) ? (r.data as T) : empty(), etag: r?.etag }
    }
    return {
      async get() {
        return (await read()).value
      },
      async update(change) {
        for (let i = 0; i < TRIES; i++) {
          const { value, etag } = await read()
          const next = change(value)
          const res = await s.setJSON(key, next, etag ? { onlyIfMatch: etag } : { onlyIfNew: true })
          if (res.modified) return next
          // Someone else wrote first: wait a moment and try again on top of theirs
          await new Promise((ok) => setTimeout(ok, 20 + Math.random() * 60))
        }
        throw new Error(`${storeName}/${key}: too many writers`)
      },
    }
  } catch (e) {
    // getStore throws straight away when there's no Blobs environment
    if (process.env.NETLIFY) throw e
    const g = globalThis as unknown as { __docs?: Record<string, unknown> }
    const all = (g.__docs ??= {})
    const id = `${storeName}/${key}`
    return {
      async get() {
        return (all[id] as T) ?? empty()
      },
      async update(change) {
        const next = change((all[id] as T) ?? empty())
        all[id] = next
        return next
      },
    }
  }
}

export const noStore = { headers: { 'Cache-Control': 'no-store' } }

export async function readBody(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const b = await req.json()
    return b && typeof b === 'object' ? b : null
  } catch {
    return null
  }
}
