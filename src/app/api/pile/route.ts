import { NextResponse } from 'next/server'
import { pileStore } from '../../2026/_pile/store'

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
