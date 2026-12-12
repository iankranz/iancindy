'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Pause, Play } from 'lucide-react'
import styles from './PhotoCycle.module.css'

// Keep in sync with WIDTHS in scripts/optimize-photo-cycle.js
const WIDTHS = [1200, 2000]

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

interface PhotoCycleProps {
  /** Folder containing the output of scripts/optimize-photo-cycle.js */
  basePath: string
  /** Photo names without the width suffix, in playback order */
  frames: string[]
  alt: string
  /** How long each photo stays up, in ms */
  frameDuration?: number
}

/**
 * Plays a series of photos like a stop-motion loop, filling its container.
 * Click to pause or play. Starts paused for visitors who prefer reduced motion.
 */
export default function PhotoCycle({
  basePath,
  frames,
  alt,
  frameDuration = 450,
}: PhotoCycleProps) {
  const rootRef = useRef<HTMLButtonElement>(null)
  const [current, setCurrent] = useState(0)
  const [isInView, setIsInView] = useState(false)
  // null until the visitor clicks; until then, follow their motion preference
  const [userPlaying, setUserPlaying] = useState<boolean | null>(null)
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false
  )
  const isPlaying = userPlaying ?? !prefersReducedMotion

  useEffect(() => {
    if (!rootRef.current) return
    const observer = new IntersectionObserver(([entry]) => setIsInView(entry.isIntersecting))
    observer.observe(rootRef.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!isPlaying || !isInView) return
    const timer = setInterval(() => {
      const images = rootRef.current?.querySelectorAll('img')
      if (!images) return
      setCurrent((previous) => {
        // Skip photos that haven't loaded yet so we never flash an empty frame
        for (let step = 1; step < images.length; step++) {
          const next = (previous + step) % images.length
          if (images[next].complete && images[next].naturalWidth > 0) return next
        }
        return previous
      })
    }, frameDuration)
    return () => clearInterval(timer)
  }, [isPlaying, isInView, frameDuration])

  return (
    <button
      ref={rootRef}
      type="button"
      className={styles.cycle}
      onClick={() => setUserPlaying(!isPlaying)}
      aria-label={`${alt}. ${isPlaying ? 'Pause' : 'Play'} animation`}
    >
      {frames.map((frame, index) => (
        <picture key={frame}>
          <source media="(max-aspect-ratio: 7/10)" srcSet={`${basePath}/${frame}-portrait.webp`} />
          {/* Frames are already sized by the script, so next/image has nothing to add */}
          <img
            alt=""
            loading={index === 0 ? 'eager' : 'lazy'}
            decoding="sync"
            sizes="max(100vw, 140vh)"
            srcSet={WIDTHS.map((w) => `${basePath}/${frame}-${w}.webp ${w}w`).join(', ')}
            src={`${basePath}/${frame}-${WIDTHS[0]}.webp`}
            className={index === current ? styles.frameVisible : styles.frame}
          />
        </picture>
      ))}
      <span className={styles.icon} aria-hidden="true">
        {isPlaying ? (
          <Pause size={22} fill="currentColor" strokeWidth={0} />
        ) : (
          <Play size={22} fill="currentColor" strokeWidth={0} className={styles.playGlyph} />
        )}
      </span>
    </button>
  )
}
