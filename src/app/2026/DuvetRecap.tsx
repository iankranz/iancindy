'use client'

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import {
  BED_HEIGHT,
  CHAPTERS,
  DECOR,
  LINKS,
  type BedObject,
  type Chapter,
} from './chapters'
import { openFrontDoor } from './FrontDoor'
import Lightbox from './Lightbox'
import Slideshow, { type Slide } from './Slideshow'
import { useBedDrag, type Layout, type Move } from './useBedDrag'
import { useBedPan } from './useBedPan'
import styles from './page.module.css'

/** CSS variables that place an item on the bed in both layouts. */
function spotVars(o: BedObject): CSSProperties {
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

/** Everything on the bed, by id, for the layout editor. */
const ALL_SPOTS: { id: string; o: BedObject }[] = [
  ...DECOR.map((d) => ({ id: d.id, o: d })),
  ...CHAPTERS.map((c) => ({ id: c.id, o: c.object })),
  ...LINKS.map((l) => ({ id: l.id, o: l })),
]

const subscribeHash = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

/** /2026#layout turns on the layout editor (for setting where things start). */
function useEditing() {
  return useSyncExternalStore(
    subscribeHash,
    () => window.location.hash === '#layout',
    () => false
  )
}

export default function DuvetRecap() {
  const [openId, setOpenId] = useState<string | null>(null)
  const index = CHAPTERS.findIndex((c) => c.id === openId)
  const chapter = index >= 0 ? CHAPTERS[index] : null
  const bedRef = useRef<HTMLDivElement>(null)
  const editing = useEditing()
  const drag = useBedDrag(bedRef, editing)
  const sheetRef = useRef<HTMLDivElement>(null)
  const pan = useBedPan(bedRef, sheetRef)
  const sel = (id: string) => (editing && drag.selected === id ? { 'data-selected': true } : {})
  // In the editor a tap only selects; nothing opens or navigates
  const guard = (e: React.MouseEvent) => {
    if (editing) e.preventDefault()
  }

  return (
    <>
      <div ref={bedRef} className={styles.bedWrap} {...pan.handlers}>
        <div
          ref={sheetRef}
          className={styles.bed}
          style={{ '--bed-hn': BED_HEIGHT.narrow, '--bed-hw': BED_HEIGHT.wide, ...pan.style } as CSSProperties}
        >
          <Lights />
          {DECOR.map((d) => (
            <div
              key={d.id}
              className={styles.item}
              style={{ ...spotVars(d), ...drag.moveStyle(d.id) }}
              data-drag
              {...drag.handlers(d.id)}
              {...sel(d.id)}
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
              {...sel(c.id)}
              onClick={(e) => (editing ? guard(e) : setOpenId(c.id))}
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
                {...sel(l.id)}
                onClick={(e) => (editing ? guard(e) : openFrontDoor())}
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
                {...sel(l.id)}
                onClick={guard}
              >
                <ObjectArt o={l} />
                <span className={styles.label}>{l.label}</span>
              </a>
            )
          )}
        </div>
      </div>
      {editing && (
        <LayoutEditor
          layout={drag.layout}
          moves={drag.moves}
          selected={drag.selected}
          adjust={drag.adjust}
          reset={drag.reset}
        />
      )}
      <div className={styles.tidy}>
        {pan.panned && (
          <button type="button" className={styles.tidyButton} onClick={pan.recenter}>
            Recenter
          </button>
        )}
        {!editing && drag.hasMoves && (
          <button
            type="button"
            className={styles.tidyButton}
            onClick={() => {
              drag.reset()
              pan.recenter()
            }}
          >
            Make the bed
          </button>
        )}
      </div>
      <ChapterSheet
        chapter={chapter}
        onClose={() => setOpenId(null)}
        prev={index > 0 ? CHAPTERS[index - 1] : undefined}
        next={index < CHAPTERS.length - 1 ? CHAPTERS[index + 1] : undefined}
        onGo={setOpenId}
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
  prev,
  next,
  onGo,
}: {
  chapter: Chapter | null
  onClose: () => void
  prev?: Chapter
  next?: Chapter
  onGo: (id: string) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  // Which photo is open full size, remembered per chapter so it resets on switch
  const [viewing, setViewing] = useState<{ chapter: string; index: number } | null>(null)
  const allPhotos: Slide[] = chapter
    ? [
        ...chapter.photos,
        ...(chapter.photoGroups ?? []).flatMap((g) => g.photos.map((p) => ({ ...p, group: g.title }))),
      ]
    : []
  const viewIndex = chapter && viewing?.chapter === chapter.id ? viewing.index : null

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
              <Slideshow
                key={chapter.id}
                slides={allPhotos}
                onOpen={(i) => setViewing({ chapter: chapter.id, index: i })}
              />
              <div className={styles.sheetHead}>
                <div className={styles.sheetObject}>
                  <ObjectArt o={chapter.object} />
                </div>
                <div>
                  <h2 id="chapter-title" className={styles.sheetTitle}>
                    {chapter.title}
                  </h2>
                  {chapter.when && <p className={styles.when}>{chapter.when}</p>}
                </div>
              </div>
              {chapter.caption && <p className={styles.caption}>{chapter.caption}</p>}
              {chapter.tidbits?.map((t) => (
                <p key={t} className={styles.tidbit}>
                  {t}
                </p>
              ))}
            </div>
            <nav className={styles.sheetNav} aria-label="Chapters">
              {prev ? (
                <button type="button" onClick={() => onGo(prev.id)} aria-label={`Previous: ${prev.title}`}>
                  <span aria-hidden="true">←</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={prev.object.src} alt="" draggable={false} />
                </button>
              ) : (
                <span />
              )}
              {next ? (
                <button type="button" onClick={() => onGo(next.id)} aria-label={`Next: ${next.title}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={next.object.src} alt="" draggable={false} />
                  <span aria-hidden="true">→</span>
                </button>
              ) : (
                <span />
              )}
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

const round = (n: number) => Math.round(n * 10) / 10

/** Final spots for one layout: the defaults in chapters.ts plus the editor's changes. */
function layoutText(layout: Layout, moves: Record<string, Move>) {
  const lines = ALL_SPOTS.map(({ id, o }) => {
    const s = o[layout]
    const m = moves[id]
    const x = round(s.x + (m?.dx ?? 0))
    const y = round(s.y + (m?.dy ?? 0))
    const w = round(s.w + (m?.dw ?? 0))
    const r = round(s.r + (m?.dr ?? 0))
    return `${id}: { x: ${x}, y: ${y}, w: ${w}, r: ${r} }`
  })
  return `${layout} layout\n${lines.join('\n')}`
}

function LayoutEditor({
  layout,
  moves,
  selected,
  adjust,
  reset,
}: {
  layout: Layout
  moves: Record<string, Move>
  selected: string | null
  adjust: (id: string, change: { dr?: number; dw?: number }) => void
  reset: () => void
}) {
  const [copied, setCopied] = useState<string | null>(null)
  const name = ALL_SPOTS.find((s) => s.id === selected)?.id
  const nudge = (change: { dr?: number; dw?: number }) => selected && adjust(selected, change)

  const copy = async () => {
    const text = layoutText(layout, moves)
    try {
      await navigator.clipboard.writeText(text)
      setCopied('Copied! Paste it to Claude.')
    } catch {
      setCopied(text)
    }
  }

  return (
    <div className={styles.editor} role="region" aria-label="Layout editor">
      <div className={styles.editorHead}>
        <strong>Layout editor · {layout === 'narrow' ? 'phone' : 'big screen'}</strong>
        <span>{name ? `Selected: ${name}` : 'Tap or drag something'}</span>
      </div>
      <div className={styles.editorRow}>
        <button type="button" disabled={!name} onClick={() => nudge({ dr: -5 })} aria-label="Turn left">
          ↺
        </button>
        <button type="button" disabled={!name} onClick={() => nudge({ dr: 5 })} aria-label="Turn right">
          ↻
        </button>
        <button type="button" disabled={!name} onClick={() => nudge({ dw: -1 })} aria-label="Smaller">
          −
        </button>
        <button type="button" disabled={!name} onClick={() => nudge({ dw: 1 })} aria-label="Bigger">
          +
        </button>
        <button type="button" onClick={reset}>
          Reset
        </button>
        <button type="button" className={styles.editorPrimary} onClick={copy}>
          Copy layout
        </button>
      </div>
      {copied &&
        (copied.includes('\n') ? (
          <textarea className={styles.editorOut} readOnly value={copied} onFocus={(e) => e.target.select()} />
        ) : (
          <p>{copied}</p>
        ))}
    </div>
  )
}
