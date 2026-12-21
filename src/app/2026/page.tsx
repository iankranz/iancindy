import type { Metadata, Viewport } from 'next'
import { Anybody, Inter, Shantell_Sans } from 'next/font/google'
import DuvetRecap from './DuvetRecap'
import FrontDoor from './FrontDoor'
import styles from './page.module.css'

const anybody = Anybody({ subsets: ['latin'], axes: ['wdth'], variable: '--font-anybody' })
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const shantell = Shantell_Sans({ subsets: ['latin'], variable: '--font-hand' })

const PREVIEW = '/images/optimized/holiday2026/DSCF2496-1200.webp'

export const metadata: Metadata = {
  title: 'Ian & Cindy’s 2026',
  description: 'Happy holidays! See what we’ve been up to in 2026.',
  openGraph: {
    title: 'Ian & Cindy’s 2026',
    description: 'Happy holidays! See what we’ve been up to in 2026.',
    images: [{ url: PREVIEW, width: 1200, height: 857, alt: 'Ian and Cindy sitting up in bed' }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ian & Cindy’s 2026',
    description: 'Happy holidays! See what we’ve been up to in 2026.',
    images: [PREVIEW],
  },
}

export const viewport: Viewport = {
  themeColor: '#f6f5f2',
}

/** A word stretched to exactly fill its box. */
function StretchedWord({ word, className }: { word: string; className: string }) {
  return (
    <svg className={className} viewBox="0 0 1000 150" preserveAspectRatio="none" aria-hidden="true">
      <text x="0" y="150" fontSize="210" textLength="1000" lengthAdjust="spacingAndGlyphs">
        {word}
      </text>
    </svg>
  )
}

export default function Holiday2026() {
  return (
    <main className={`${styles.page} ${anybody.variable} ${inter.variable} ${shantell.variable}`}>
      <FrontDoor />

      <DuvetRecap
        heading={
          <header className={styles.header}>
            <h1 className={styles.year} aria-label="Happy holidays">
              <StretchedWord word="HAPPY" className={styles.yearWord} />
              <StretchedWord word="HOLIDAYS" className={styles.yearWord} />
            </h1>
            <p className={styles.intro}>
              Drag objects and explore, tap to learn more.{' '}
              <span className={styles.introLine}>Turn lights on and off for everyone to see.</span>
            </p>
          </header>
        }
      />

      <footer className={styles.footer}>
        <p className={styles.love}>Love, Ian &amp; Cindy</p>
      </footer>
    </main>
  )
}
