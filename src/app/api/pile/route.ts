import { randomUUID } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { pileStore } from '../../2026/_pile/store'
import { LIMITS, type PileItem } from '../../2026/_pile/types'

export const dynamic = 'force-dynamic'

/** Everything visitors have added to the 2026 pile, newest first. */
export async function GET() {
  const items = await pileStore().list()
  items.sort((a, b) => b.createdAt - a.createdAt)
  return NextResponse.json(
    { items },
    // A short CDN cache keeps a busy day cheap; new items show within seconds
    { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=10, stale-while-revalidate=60' } },
  )
}

const KINDS = new Set<PileItem['kind']>(['polaroid', 'tag', 'object'])

/** Image types we accept, recognised by their first bytes rather than the browser's say-so. */
function sniff(b: Uint8Array): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png'
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to))
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp'
  return null
}

function bad(error: string) {
  return NextResponse.json({ error }, { status: 400 })
}

/** Add something to the pile: multipart form with kind, name, text, and image + aspect for photos. */
export async function POST(req: NextRequest) {
  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return bad('Expected a form')
  }

  const kind = String(form.get('kind') ?? '') as PileItem['kind']
  const name = String(form.get('name') ?? '').trim().slice(0, LIMITS.name)
  const text = String(form.get('text') ?? '').trim().slice(0, LIMITS.text)
  // A hidden field people can't see; bots tend to fill it in
  if (form.get('website')) return NextResponse.json({ ok: true })
  if (!KINDS.has(kind)) return bad('Unknown kind')
  if (!name) return bad('Add your name')
  if (kind === 'tag' && !text) return bad('Write a message')

  const id = randomUUID()
  const item: PileItem = { id, kind, name, text, createdAt: Date.now() }

  let image: { data: ArrayBuffer; type: string } | undefined
  if (kind !== 'tag') {
    const file = form.get('image')
    if (!(file instanceof Blob) || file.size === 0) return bad('Add a photo')
    if (file.size > LIMITS.imageBytes) return bad('That photo is too big')
    const data = await file.arrayBuffer()
    const type = sniff(new Uint8Array(data.slice(0, 12)))
    if (!type) return bad('That doesn’t look like a photo')
    image = { data, type }
    item.image = `/api/pile/image/${id}`
    const aspect = Number(form.get('aspect'))
    item.aspect = Number.isFinite(aspect) ? Math.min(5, Math.max(0.2, aspect)) : 1
  }

  await pileStore().put(item, image)
  return NextResponse.json({ item }, { status: 201 })
}
