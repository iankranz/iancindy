'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import PhotoCycle from '../components/PhotoCycle'
import { BURST_FRAMES, BURST_PATH } from './frames'
import styles from './page.module.css'

const noSubscription = () => () => {}

const OPEN_EVENT = 'holiday2026:front-door'

/** Bring the front door back, e.g. from the polaroid on the bed. */
export function openFrontDoor() {
  window.dispatchEvent(new Event(OPEN_EVENT))
}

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
  // A link with a hash skips the door, until something asks for it again
  const [reopened, setReopened] = useState(false)
  const isUp = state !== 'gone' && (!hasHash || reopened)

  useEffect(() => {
    const open = () => {
      setReopened(true)
      setState('open')
    }
    window.addEventListener(OPEN_EVENT, open)
    return () => window.removeEventListener(OPEN_EVENT, open)
  }, [])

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
