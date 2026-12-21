import { getStore } from '@netlify/blobs'
import { ALL_ON, BULB_COUNT, isLights } from '../../2026/lights'

/**
 * The shared string of lights: which bulbs are on, for everyone.
 *
 *   GET  → { bulbs: "110101…" }
 *   POST { i }        → flip bulb i
 *   POST { all: bool } → whole strand on or off
 *
 * Kept in Netlify Blobs (store "lights-2026"). Outside Netlify (local dev)
 * an in-memory copy stands in.
 */

export const dynamic = 'force-dynamic'

const KEY = 'bulbs'

interface Store {
  get(): Promise<string>
  set(v: string): Promise<void>
}

function store(): Store {
  try {
    const s = getStore({ name: 'lights-2026', consistency: 'strong' })
    return {
      async get() {
        const v = await s.get(KEY)
        return isLights(v) ? v : ALL_ON
      },
      async set(v) {
        await s.set(KEY, v)
      },
    }
  } catch (e) {
    // getStore throws straight away when there's no Blobs environment
    if (process.env.NETLIFY) throw e
    const g = globalThis as unknown as { __lights?: string }
    return {
      async get() {
        return g.__lights ?? ALL_ON
      },
      async set(v) {
        g.__lights = v
      },
    }
  }
}

const json = (bulbs: string) =>
  Response.json({ bulbs }, { headers: { 'Cache-Control': 'no-store' } })

export async function GET() {
  return json(await store().get())
}

export async function POST(req: Request) {
  let body: { i?: unknown; all?: unknown }
  try {
    body = await req.json()
  } catch {
    return new Response('Bad request', { status: 400 })
  }
  const s = store()
  const now = await s.get()
  let next: string
  if (typeof body.all === 'boolean') {
    next = (body.all ? '1' : '0').repeat(BULB_COUNT)
  } else if (Number.isInteger(body.i) && (body.i as number) >= 0 && (body.i as number) < BULB_COUNT) {
    const i = body.i as number
    next = now.slice(0, i) + (now[i] === '1' ? '0' : '1') + now.slice(i + 1)
  } else {
    return new Response('Bad request', { status: 400 })
  }
  await s.set(next)
  return json(next)
}
