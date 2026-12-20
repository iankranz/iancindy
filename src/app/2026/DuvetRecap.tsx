'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  BED_HEIGHT,
  CHAPTERS,
  DECOR,
  LINKS,
  type BedObject,
  type Chapter,
  type ChapterPhoto,
} from './chapters'
import { openFrontDoor } from './FrontDoor'
import Lightbox from './Lightbox'
import { useBedDrag } from './useBedDrag'
import { placeVisitors } from './_pile/placement'
import { usePile } from './_pile/usePile'
import VisitorArt, { describe } from './_pile/VisitorItem'
import AddToPile from './_pile/AddToPile'
import type { PileItem } from './_pile/types'
import styles from './page.module.css'

/** Where visitor items start: room for the "everyone else's" note below our things */
const PILE_TOP = { narrow: BED_HEIGHT.narrow + 12, wide: BED_HEIGHT.wide + 2 }

/** CSS variables that place an item on the bed in both layouts. */
function spotVars(o: Pick<BedObject, 'narrow' | 'wide'>): CSSProperties {
  return {
    '--nx': o.narrow.x,
    '--ny': o.narrow.y,
    '--nw': o.narrow.w,
    '--nr': `${o.narrow.r}deg`,
    '--wx': o.wide.x,
    '--wy': o.wide.y,
    '--ww': o.wide.w,
    '--wr': `${o.wide.r}deg`,
  } as CSSProperties
}

function ObjectArt({ o }: { o: BedObject }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={styles.cutout}
      src={o.src}
      alt=""
      draggable={false}
      style={{ aspectRatio: o.aspect }}
    />
  )
}

export default function DuvetRecap() {
  const [openId, setOpenId] = useState<string | null>(null)
  const index = CHAPTERS.findIndex((c) => c.id === openId)
  const chapter = index >= 0 ? CHAPTERS[index] : null
  const bedRef = useRef<HTMLDivElement>(null)
  const drag = useBedDrag(bedRef)
  const pile = usePile()
  const [justUs, setJustUs] = useState(false)
  const [adding, setAdding] = useState(false)
  const [fresh, setFresh] = useState<string | null>(null)

  const onAdded = (item: PileItem) => {
    pile.add(item)
    setJustUs(false)
    setFresh(item.id)
  }

  // Show someone what they just added
  useEffect(() => {
    if (!fresh) return
    const el = document.querySelector(`[data-id="${CSS.escape(fresh)}"]`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    const t = window.setTimeout(() => setFresh(null), 2400)
    return () => window.clearTimeout(t)
  }, [fresh])
  const showPile = !justUs && pile.items.length > 0
  const { placed, heights } = placeVisitors(pile.items, PILE_TOP)
  const bedH = showPile ? { narrow: heights.narrow + 4, wide: heights.wide + 2 } : BED_HEIGHT

  return (
    <>
      <div ref={bedRef} className={styles.bedWrap}>
        <div
          className={styles.bed}
          style={{ '--bed-hn': bedH.narrow, '--bed-hw': bedH.wide } as CSSProperties}
        >
          <Lights />
          {DECOR.map((d) => (
            <div
              key={d.id}
              className={styles.item}
              style={{ ...spotVars(d), ...drag.moveStyle(d.id) }}
              data-drag
              {...drag.handlers(d.id)}
              aria-hidden="true"
            >
              <ObjectArt o={d} />
            </div>
          ))}
          {CHAPTERS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={styles.item}
              style={{ ...spotVars(c.object), ...drag.moveStyle(c.id) }}
              data-drag
              {...drag.handlers(c.id)}
              onClick={() => setOpenId(c.id)}
              aria-label={`${c.title}: ${c.object.alt}`}
            >
              <ObjectArt o={c.object} />
              <span className={styles.label}>{c.label}</span>
            </button>
          ))}
          {LINKS.map((l) =>
            l.to === 'front-door' ? (
              <button
                key={l.id}
                type="button"
                className={styles.item}
                style={{ ...spotVars(l), ...drag.moveStyle(l.id) }}
                data-drag
                {...drag.handlers(l.id)}
                onClick={openFrontDoor}
                aria-label={l.alt}
              >
                <ObjectArt o={l} />
                <span className={styles.label}>{l.label}</span>
              </button>
            ) : (
              <a
                key={l.id}
                className={styles.item}
                style={{ ...spotVars(l), ...drag.moveStyle(l.id) }}
                href={l.to}
                aria-label={l.alt}
                draggable={false}
                data-drag
                {...drag.handlers(l.id)}
              >
                <ObjectArt o={l} />
                <span className={styles.label}>{l.label}</span>
              </a>
            )
          )}
          {showPile && (
            <>
              <p
                className={styles.pileNote}
                style={{ '--ny': BED_HEIGHT.narrow + 2, '--wy': BED_HEIGHT.wide - 4 } as CSSProperties}
              >
                …and everyone else’s 2026
              </p>
              {placed.map((it) => (
                <div
                  key={it.id}
                  data-id={it.id}
                  data-fresh={fresh === it.id || undefined}
                  className={styles.item}
                  style={{ ...spotVars(it), ...drag.moveStyle(`v:${it.id}`) }}
                  data-drag
                  {...drag.handlers(`v:${it.id}`)}
                  role="img"
                  aria-label={describe(it)}
                >
                  <VisitorArt item={it} />
                  {pile.isAdmin && (
                    <button
                      type="button"
                      className={styles.adminRemove}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => pile.remove(it.id)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      </div>
      <div className={styles.dock}>
        {pile.items.length > 0 && (
          <button
            type="button"
            className={styles.dockToggle}
            aria-pressed={justUs}
            onClick={() => setJustUs((v) => !v)}
          >
            Just Ian &amp; Cindy’s
          </button>
        )}
        <button type="button" className={styles.dockAdd} onClick={() => setAdding(true)}>
          + Add yours
        </button>
      </div>
      <AddToPile open={adding} onClose={() => setAdding(false)} onAdded={onAdded} />
      <div className={styles.tidy}>
        {drag.hasMoves && (
          <button type="button" className={styles.tidyButton} onClick={drag.reset}>
            Make the bed (put everything back)
          </button>
        )}
      </div>
      <ChapterSheet
        chapter={chapter}
        onClose={() => setOpenId(null)}
        onPrev={index > 0 ? () => setOpenId(CHAPTERS[index - 1].id) : undefined}
        onNext={index < CHAPTERS.length - 1 ? () => setOpenId(CHAPTERS[index + 1].id) : undefined}
      />
    </>
  )
}

/** A strand of fairy lights across the top of the duvet. */
function Lights() {
  const bulbs = [6, 17, 28, 39, 50, 61, 72, 83, 94]
  const y = (x: number) => 5 + 2.2 * Math.sin((x / 100) * Math.PI * 3)
  return (
    <svg className={styles.lights} viewBox="0 0 100 10" aria-hidden="true">
      <path
        d={`M0 ${y(0)} ${Array.from({ length: 51 }, (_, i) => `L${i * 2} ${y(i * 2).toFixed(2)}`).join(' ')}`}
        fill="none"
        stroke="#2f4a2c"
        strokeWidth="0.2"
      />
      {bulbs.map((x) => (
        <circle key={x} cx={x} cy={y(x) + 0.6} r="0.6" fill="#fff3b0" stroke="#e8c95a" strokeWidth="0.15" />
      ))}
    </svg>
  )
}

function ChapterSheet({
  chapter,
  onClose,
  onPrev,
  onNext,
}: {
  chapter: Chapter | null
  onClose: () => void
  onPrev?: () => void
  onNext?: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  // Which photo is open full size, remembered per chapter so it resets on switch
  const [viewing, setViewing] = useState<{ chapter: string; index: number } | null>(null)
  const allPhotos = chapter
    ? [...chapter.photos, ...(chapter.photoGroups ?? []).flatMap((g) => g.photos)]
    : []
  const viewIndex = chapter && viewing?.chapter === chapter.id ? viewing.index : null
  const openPhoto = (p: ChapterPhoto) => {
    if (chapter) setViewing({ chapter: chapter.id, index: allPhotos.indexOf(p) })
  }

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (chapter && !d.open) d.showModal()
    if (!chapter && d.open) d.close()
    bodyRef.current?.scrollTo({ top: 0 })
  }, [chapter])

  return (
    <>
      <dialog
        ref={ref}
        className={styles.sheet}
        onClose={onClose}
        onClick={(e) => {
          // A click on the backdrop lands on the dialog element itself
          if (e.target === e.currentTarget) onClose()
        }}
        aria-labelledby="chapter-title"
      >
        {chapter && (
          <div className={styles.sheetInner}>
            <div className={styles.sheetTop}>
              <span className={styles.grabber} aria-hidden="true" />
              <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <path
                    d="M6 6l12 12M18 6L6 18"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
            <div ref={bodyRef} className={styles.sheetBody}>
              <div className={styles.sheetObject}>
                <ObjectArt o={chapter.object} />
              </div>
              <h2 id="chapter-title" className={styles.sheetTitle}>
                {chapter.title}
              </h2>
              {chapter.when ? (
                <p className={styles.when}>{chapter.when}</p>
              ) : (
                <p className={`${styles.when} ${styles.placeholderText}`}>[When: coming soon]</p>
              )}
              {chapter.caption ? (
                <p className={styles.caption}>{chapter.caption}</p>
              ) : (
                <p className={`${styles.caption} ${styles.placeholderText}`}>[Caption coming soon]</p>
              )}
              {chapter.tidbits?.map((t) => (
                <p key={t} className={styles.tidbit}>
                  {t}
                </p>
              ))}
              <div className={styles.photos}>
                {chapter.photos.map((p) => (
                  <button key={p.src} type="button" className={styles.photo} onClick={() => openPhoto(p)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.src} alt={p.alt} loading="lazy" />
                  </button>
                ))}
                {chapter.photos.length === 0 &&
                  !chapter.photoGroups &&
                  Array.from({ length: chapter.photoSlots }, (_, i) => (
                    <div key={i} className={`${styles.photo} ${styles.photoSlot}`}>
                      Photo coming soon
                    </div>
                  ))}
              </div>
              {chapter.photoGroups?.map((g) => (
                <section key={g.title} className={styles.photoGroup}>
                  <h3 className={styles.photoGroupTitle}>{g.title}</h3>
                  <div className={styles.photos}>
                    {g.photos.map((p) => (
                      <button key={p.src} type="button" className={styles.photo} onClick={() => openPhoto(p)}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.src} alt={p.alt} loading="lazy" />
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
            <nav className={styles.sheetNav} aria-label="Chapters">
              <button type="button" onClick={onPrev} disabled={!onPrev}>
                ← Back
              </button>
              <button type="button" onClick={onNext} disabled={!onNext}>
                Next →
              </button>
            </nav>
          </div>
        )}
      </dialog>
      <Lightbox
        photos={allPhotos}
        index={viewIndex}
        onChange={(i) => setViewing(i === null || !chapter ? null : { chapter: chapter.id, index: i })}
      />
    </>
  )
}
