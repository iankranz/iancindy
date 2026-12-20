'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import PhotoCycle from '../components/PhotoCycle'
import { BURST_FRAMES, BURST_PATH } from './frames'
import styles from './page.module.css'

/** A word stretched to exactly fill its box, whatever the screen shape. */
function StretchedWord({ word }: { word: string }) {
  return (
    <svg className={styles.doorWord} viewBox="0 0 1000 70" preserveAspectRatio="none" aria-hidden="true">
      <text x="0" y="70" fontSize="100" textLength="1000" lengthAdjust="spacingAndGlyphs">
        {word}
      </text>
    </svg>
  )
}

const noSubscription = () => () => {}

// How long the door takes to lift away; keep in sync with .doorLeaving
const LIFT_MS = 700

/**
 * The flipbook from the coming-soon page, laid over the card until the
 * visitor taps "Take a peek". Links with a hash (like #admin=…) skip it.
 */
export default function FrontDoor() {
  const [state, setState] = useState<'open' | 'leaving' | 'gone'>('open')

  const hasHash = useSyncExternalStore(
    noSubscription,
    () => window.location.hash !== '',
    () => false
  )
  const isUp = state !== 'gone' && !hasHash

  // The card underneath shouldn't scroll while the door is up
  useEffect(() => {
    if (!isUp) return
    const previous = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = previous
    }
  }, [isUp])

  useEffect(() => {
    if (state !== 'leaving') return
    const timer = setTimeout(() => setState('gone'), LIFT_MS)
    return () => clearTimeout(timer)
  }, [state])

  if (!isUp) return null

  return (
    <section
      className={state === 'leaving' ? `${styles.door} ${styles.doorLeaving}` : styles.door}
      aria-label="Welcome"
    >
      <PhotoCycle
        basePath={BURST_PATH}
        frames={BURST_FRAMES}
        alt="Ian and Cindy sitting up in bed with milk, cookies and champagne"
      />
      <div className={styles.doorContent}>
        <h2 className={styles.doorTitle} aria-label="Happy holidays">
          <StretchedWord word="HAPPY" />
          <StretchedWord word="HOLIDAYS" />
        </h2>
        <div className={styles.doorPanel}>
          <p className={styles.doorMessage}>
            Hi! 2026 was a big one, so we spread it all out on the bed. Come take a look.
          </p>
          <button
            type="button"
            className={styles.doorButton}
            onClick={() => {
              window.scrollTo(0, 0)
              setState('leaving')
            }}
          >
            Take a peek
          </button>
        </div>
      </div>
    </section>
  )
}
