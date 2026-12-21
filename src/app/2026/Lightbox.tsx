'use client'

import { useCallback, useRef } from 'react'
import type { ChapterPhoto } from './chapters'
import styles from './page.module.css'
import { useDialog } from './useDialog'

/**
 * Full-screen view of one photo, opened from a chapter's gallery. Arrows,
 * swipes and the arrow keys step through the chapter's photos.
 */
export default function Lightbox({
  photos,
  index,
  onChange,
}: {
  photos: ChapterPhoto[]
  index: number | null
  onChange: (index: number | null) => void
}) {
  const swipeFrom = useRef<number | null>(null)
  const photo = index === null ? null : photos[index]
  const prev = index !== null && index > 0 ? index - 1 : null
  const next = index !== null && index < photos.length - 1 ? index + 1 : null

  const { ref, requestClose, onCancel } = useDialog(
    photo !== null,
    useCallback(() => onChange(null), [onChange])
  )

  return (
    <dialog
      ref={ref}
      className={styles.lightbox}
      aria-label="Photo"
      onClose={() => onChange(null)}
      onCancel={onCancel}
      onClick={(e) => {
        // Tapping the dark area around the photo closes it
        if (e.target === e.currentTarget) requestClose()
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' && prev !== null) onChange(prev)
        if (e.key === 'ArrowRight' && next !== null) onChange(next)
      }}
      onPointerDown={(e) => {
        swipeFrom.current = e.clientX
      }}
      onPointerUp={(e) => {
        const from = swipeFrom.current
        swipeFrom.current = null
        if (from === null) return
        const dx = e.clientX - from
        if (dx > 50 && prev !== null) onChange(prev)
        if (dx < -50 && next !== null) onChange(next)
      }}
    >
      {photo && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={photo.src}
            className={styles.lightboxImage}
            src={photo.src}
            alt={photo.alt}
            draggable={false}
            onClick={requestClose}
          />
          <button
            type="button"
            className={styles.lightboxClose}
            onClick={requestClose}
            aria-label="Close photo"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </button>
          {photos.length > 1 && (
            <>
              <button
                type="button"
                className={`${styles.lightboxNav} ${styles.lightboxPrev}`}
                onClick={() => prev !== null && onChange(prev)}
                disabled={prev === null}
                aria-label="Previous photo"
              >
                ←
              </button>
              <button
                type="button"
                className={`${styles.lightboxNav} ${styles.lightboxNext}`}
                onClick={() => next !== null && onChange(next)}
                disabled={next === null}
                aria-label="Next photo"
              >
                →
              </button>
              <p className={styles.lightboxCount} aria-live="polite">
                {(index ?? 0) + 1} / {photos.length}
              </p>
            </>
          )}
        </>
      )}
    </dialog>
  )
}
