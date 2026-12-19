import { timingSafeEqual } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { pileStore } from '../../../2026/_pile/store'

/**
 * Take something off the pile. Needs the PILE_ADMIN_KEY environment variable
 * (set it in Netlify) sent as the x-admin-key header. The card sends it for
 * you when opened as /2026#admin=<key>.
 */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAdmin(req.headers.get('x-admin-key'))) {
    return NextResponse.json({ error: 'Not allowed' }, { status: 403 })
  }
  const { id } = await params
  await pileStore().remove(id)
  return NextResponse.json({ ok: true })
}

function isAdmin(given: string | null) {
  const key = process.env.PILE_ADMIN_KEY
  if (!key || !given) return false
  const a = Buffer.from(given)
  const b = Buffer.from(key)
  return a.length === b.length && timingSafeEqual(a, b)
}
