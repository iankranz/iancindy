import { getStore } from '@netlify/blobs'
import type { PileItem } from './types'

/**
 * Storage for the public pile, in Netlify Blobs (no extra service to run).
 *
 *   items/<id>   the item's JSON
 *   images/<id>  its photo or cut-out, if it has one
 *
 * Outside Netlify (local `next dev`) there is no Blobs environment, so a
 * throwaway in-memory store stands in. Set PILE_SAMPLES=1 to start it with
 * a few sample items.
 */

type Image = { data: ArrayBuffer; type: string }

interface PileStore {
  list(): Promise<PileItem[]>
  get(id: string): Promise<PileItem | null>
  put(item: PileItem, image?: Image): Promise<void>
  image(id: string): Promise<Image | null>
  remove(id: string): Promise<void>
}

function blobsStore(): PileStore {
  const store = getStore({ name: 'pile-2026', consistency: 'strong' })
  const get = (id: string) => store.get(`items/${id}`, { type: 'json' }) as Promise<PileItem | null>
  return {
    async list() {
      const { blobs } = await store.list({ prefix: 'items/' })
      const items = await Promise.all(blobs.map((b) => get(b.key.slice('items/'.length))))
      return items.filter((i): i is PileItem => i !== null)
    },
    get,
    async put(item, image) {
      // Image first, so an item never points at a missing image
      if (image) await store.set(`images/${item.id}`, image.data, { metadata: { type: image.type } })
      await store.setJSON(`items/${item.id}`, item)
    },
    async image(id) {
      const res = await store.getWithMetadata(`images/${id}`, { type: 'arrayBuffer' })
      if (!res) return null
      return { data: res.data, type: String(res.metadata.type ?? 'image/webp') }
    },
    async remove(id) {
      await store.delete(`items/${id}`)
      await store.delete(`images/${id}`)
    },
  }
}

function memoryStore(): PileStore {
  const g = globalThis as unknown as { __pile?: { items: Map<string, PileItem>; images: Map<string, Image> } }
  if (!g.__pile) {
    g.__pile = { items: new Map(), images: new Map() }
    if (process.env.PILE_SAMPLES === '1') {
      for (const s of SAMPLES) g.__pile.items.set(s.id, s)
    }
  }
  const m = g.__pile
  return {
    async list() {
      return [...m.items.values()]
    },
    async get(id) {
      return m.items.get(id) ?? null
    },
    async put(item, image) {
      if (image) m.images.set(item.id, image)
      m.items.set(item.id, item)
    },
    async image(id) {
      return m.images.get(id) ?? null
    },
    async remove(id) {
      m.items.delete(id)
      m.images.delete(id)
    },
  }
}

export function pileStore(): PileStore {
  try {
    return blobsStore()
  } catch (e) {
    // getStore throws straight away when there's no Blobs environment
    if (process.env.NETLIFY) throw e
    return memoryStore()
  }
}

/** Dev-only sample items. The pictures are our own cut-outs as stand-ins. */
const SAMPLES: PileItem[] = [
  { id: 's1', kind: 'tag', name: 'Mom', text: 'So proud of you two. Merry Christmas!', createdAt: 1 },
  { id: 's2', kind: 'object', name: 'Priya', text: 'found this on the beach', image: '/images/2026/objects/shell.webp', aspect: 380 / 243, createdAt: 2 },
  { id: 's3', kind: 'polaroid', name: 'Sam', text: 'band reunion tour', image: '/images/optimized/holiday2026/DSCF2512-1200.webp', createdAt: 3 },
  { id: 's4', kind: 'tag', name: 'Dan', text: 'Kili next year? I’m in.', createdAt: 4 },
  { id: 's5', kind: 'object', name: 'Jess', text: 'champagne for the next one', image: '/images/2026/objects/champagne.webp', aspect: 492 / 275, createdAt: 5 },
]
