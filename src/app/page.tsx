import type { Metadata } from 'next'
import { Anybody } from 'next/font/google'
import PhotoCycle from './components/PhotoCycle'
import { BURST_FRAMES as FRAMES } from './2026/frames'
import styles from './page.module.css'

// Variable width: wide letters on landscape screens, narrow ones on phones
const anybody = Anybody({ subsets: ['latin'], axes: ['wdth'], display: 'block' })

const PHOTOS = '/images/optimized/holiday2026'

// Replaces the 2025 card's share preview from the root layout
export const metadata: Metadata = {
  title: 'Coming soon',
  description: 'Coming soon',
  openGraph: {
    title: 'Coming soon',
    description: 'Coming soon',
    images: [{ url: `${PHOTOS}/DSCF2496-1200.webp`, width: 1200, height: 857, alt: 'Ian and Cindy' }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Coming soon',
    description: 'Coming soon',
    images: [`${PHOTOS}/DSCF2496-1200.webp`],
  },
}


/** A word stretched to exactly fill its box, whatever the screen shape. */
function StretchedWord({ word, className }: { word: string; className: string }) {
  return (
    <svg className={className} viewBox="0 0 1000 70" preserveAspectRatio="none" aria-hidden="true">
      <text x="0" y="70" fontSize="100" textLength="1000" lengthAdjust="spacingAndGlyphs">
        {word}
      </text>
    </svg>
  )
}

export default function Home() {
  return (
    <main className={`${styles.page} ${anybody.className}`}>
      <PhotoCycle
        basePath={PHOTOS}
        frames={FRAMES}
        alt="Ian and Cindy sitting up in bed with milk, cookies and champagne"
      />
      <h1 className={styles.title} aria-label="Coming soon">
        <StretchedWord word="COMING" className={styles.word} />
        <StretchedWord word="SOON" className={styles.word} />
      </h1>
    </main>
  )
}
