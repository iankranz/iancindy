import type { Metadata } from 'next'
import Report from './Report'

export const metadata: Metadata = {
  title: '2026 reacts & comments',
  robots: { index: false, follow: false },
}

/** Our view of every react and comment on the 2026 card, by chapter. Not linked from the card. */
export default function ReportPage() {
  return <Report />
}
