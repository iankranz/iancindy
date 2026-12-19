import { pileStore } from '../../../../2026/_pile/store'

/** A visitor's photo or cut-out. Images never change once added. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const img = await pileStore().image(id)
  if (!img) return new Response('Not found', { status: 404 })
  return new Response(img.data, {
    headers: {
      'Content-Type': img.type,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
