'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ChapterPhoto } from './chapters'
import styles from './page.module.css'

export type Slide = ChapterPhoto & { group?: string }

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
const SLIDE_MS = 3500

function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/**
 * A chapter's photos one at a time, big, advancing on their own like the
 * welcome flipbook (slower, with a fade). Swipe, arrows or dots to move,
 * and tap a photo to open it full screen. Any manual move pauses it.
 */
export default function Slideshow({ slides, onOpen }: { slides: Slide[]; onOpen: (index: number) => void }) {
  const [current, setCurrent] = useState(0)
  const [userPlaying, setUserPlaying] = useState<boolean | null>(null)
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false
  )
  const isPlaying = slides.length > 1 && (userPlaying ?? !prefersReducedMotion)
  const swipeFrom = useRef<number | null>(null)

  useEffect(() => {
    if (!isPlaying) return
    const timer = setInterval(() => setCurrent((i) => (i + 1) % slides.length), SLIDE_MS)
    return () => clearInterval(timer)
  }, [isPlaying, slides.length])

  if (slides.length === 0) return null

  const goTo = (i: number) => {
    setUserPlaying(false)
    setCurrent((i + slides.length) % slides.length)
  }
  const slide = slides[current]

  return (
    <div className={styles.slideshow} aria-roledescription="slideshow">
      <div
        className={styles.slides}
        onPointerDown={(e) => {
          swipeFrom.current = e.clientX
        }}
        onPointerUp={(e) => {
          const from = swipeFrom.current
          swipeFrom.current = null
          if (from === null) return
          const dx = e.clientX - from
          if (dx > 40) goTo(current - 1)
          else if (dx < -40) goTo(current + 1)
          else onOpen(current)
        }}
      >
        {slides.map((s, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={s.src}
            src={s.src}
            alt={i === current ? s.alt : ''}
            aria-hidden={i !== current}
            loading={i <= 1 ? 'eager' : 'lazy'}
            draggable={false}
            className={i === current ? styles.slideVisible : styles.slide}
          />
        ))}
        {slide.group && <span className={styles.slideGroup}>{slide.group}</span>}
      </div>
      {slides.length > 1 && (
        <div className={styles.slideControls}>
          <button type="button" onClick={() => goTo(current - 1)} aria-label="Previous photo">
            ←
          </button>
          <div className={styles.slideDots}>
            {slides.map((s, i) => (
              <button
                key={s.src}
                type="button"
                className={i === current ? styles.dotOn : styles.dot}
                onClick={() => goTo(i)}
                aria-label={`Photo ${i + 1} of ${slides.length}`}
                aria-current={i === current}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setUserPlaying(!isPlaying)}
            aria-label={isPlaying ? 'Pause slideshow' : 'Play slideshow'}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              {isPlaying ? (
                <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />
              ) : (
                <path d="M8 5l11 7-11 7z" fill="currentColor" />
              )}
            </svg>
          </button>
          <button type="button" onClick={() => goTo(current + 1)} aria-label="Next photo">
            →
          </button>
        </div>
      )}
    </div>
  )
}
