'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react'
import LightSwitch from './LightSwitch'
import {
  BED_HEIGHT,
  CHAPTERS,
  DECOR,
  LINKS,
  type BedLink,
  type BedObject,
  type Chapter,
} from './chapters'
import { openFrontDoor } from './FrontDoor'
import Comments from './Comments'
import Lightbox from './Lightbox'
import Reacts from './Reacts'
import Slideshow, { type Slide } from './Slideshow'
import StringLights, { LIGHTS_DRAFT_KEY, LIGHTS_RESET_EVENT, lightsText, saveDraft } from './StringLights'
import { useBedDrag, type Move } from './useBedDrag'
import { forceLayout, NARROW_QUERY, useForcedLayout, type Layout } from './useLayout'
import { useBedPan } from './useBedPan'
import styles from './page.module.css'
import { useDialog } from './useDialog'

/** CSS variables that place an item on the bed in both layouts (the CSS picks one). */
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

const TIDY_MS = 700

/** The canvas: the heading (passed in) and the bed, plus the sign-off corner and dialogs. */
export default function DuvetRecap({ heading, signoff }: { heading: ReactNode; signoff: ReactNode }) {
  const [open, setOpen] = useState<{ id: string; dir?: 'next' | 'prev' } | null>(null)
  const [pastCard, setPastCard] = useState<BedLink | null>(null)
  const [tidying, setTidying] = useState(false)
  const index = CHAPTERS.findIndex((c) => c.id === open?.id)
  const chapter = index >= 0 ? CHAPTERS[index] : null
  const canvasRef = useRef<HTMLDivElement>(null)
  const bedRef = useRef<HTMLDivElement>(null)
  const editing = useEditing()
  const drag = useBedDrag(bedRef, editing)
  const pan = useBedPan(canvasRef)
  const forced = useForcedLayout()
  // Switching layouts in the editor re-fits the canvas
  const recenterRef = useRef(pan.recenter)
  useEffect(() => {
    recenterRef.current = pan.recenter
  })
  useEffect(() => {
    // Phone layout on a big screen: show it in a phone-sized frame
    const page = canvasRef.current?.parentElement
    const framed = forced === 'narrow' && !window.matchMedia(NARROW_QUERY).matches
    if (page) page.toggleAttribute('data-frame', framed)
    recenterRef.current()
  }, [forced])
  // Leaving the editor goes back to the screen's own layout
  useEffect(() => {
    if (!editing) forceLayout(null)
  }, [editing])
  const setOpenId = (id: string) => setOpen({ id })
  const makeBed = () => {
    setTidying(true)
    drag.reset()
    pan.recenter()
    window.setTimeout(() => setTidying(false), TIDY_MS)
  }
  const sel = (id: string) => (editing && drag.selected === id ? { 'data-selected': true } : {})
  // In the editor a tap only selects; nothing opens or navigates
  const guard = (e: React.MouseEvent) => {
    if (editing) e.preventDefault()
  }

  const showRecenter = pan.moved
  const showMakeBed = !editing && drag.hasMoves

  return (
    <>
      <div ref={canvasRef} className={styles.canvas} data-layout={forced ?? undefined}>
        {heading}
        <div ref={bedRef} className={styles.bedWrap}>
          <div
            className={styles.bed}
            style={{ '--bed-hn': BED_HEIGHT.narrow, '--bed-hw': BED_HEIGHT.wide } as CSSProperties}
            data-tidying={tidying || undefined}
          >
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
                <button
                  key={l.id}
                  type="button"
                  className={styles.item}
                  style={{ ...spotVars(l), ...drag.moveStyle(l.id) }}
                  aria-label={l.alt}
                  data-drag
                  {...drag.handlers(l.id)}
                  {...sel(l.id)}
                  onClick={(e) => (editing ? guard(e) : setPastCard(l))}
                >
                  <ObjectArt o={l} />
                  <span className={styles.label}>{l.label}</span>
                </button>
              )
            )}
          </div>
        </div>
        <StringLights editing={editing} />
      </div>
      {editing && (
        <LayoutEditor
          layout={drag.layout}
          moves={drag.moves}
          selected={drag.selected}
          adjust={drag.adjust}
          reset={drag.reset}
          replace={drag.replace}
        />
      )}
      {/* Bottom-right corner: the sign-off, with Re-center / Make the bed in one card.
          Phones stack the card above the sign-off; big screens float it bottom-center.
          Both stay mounted so they can animate in and out. */}
      <LightSwitch />
      <div className={styles.corner}>
        <div className={styles.actions} data-hidden={!(showRecenter || showMakeBed) || undefined}>
          <div className={styles.slot} data-hidden={!showRecenter || undefined} inert={!showRecenter}>
            <div className={styles.slotInner}>
              <button type="button" className={styles.action} onClick={pan.recenter}>
                Re-center
              </button>
            </div>
          </div>
          <div className={styles.slot} data-hidden={!showMakeBed || undefined} inert={!showMakeBed}>
            <div className={styles.slotInner}>
              <button type="button" className={styles.action} onClick={makeBed}>
                Make the bed
              </button>
            </div>
          </div>
        </div>
        {signoff}
      </div>
      <ChapterSheet
        chapter={chapter}
        dir={open?.dir}
        onClose={useCallback(() => setOpen(null), [])}
        // Arrows loop: the first chapter's back arrow goes to the last, and vice versa
        prev={index >= 0 ? CHAPTERS[(index - 1 + CHAPTERS.length) % CHAPTERS.length] : undefined}
        next={index >= 0 ? CHAPTERS[(index + 1) % CHAPTERS.length] : undefined}
        onGo={(id, dir) => setOpen({ id, dir })}
      />
      <PastCardSheet card={pastCard} onClose={useCallback(() => setPastCard(null), [])} />
    </>
  )
}

function ChapterSheet({
  chapter,
  dir,
  onClose,
  prev,
  next,
  onGo,
}: {
  chapter: Chapter | null
  dir?: 'next' | 'prev'
  onClose: () => void
  prev?: Chapter
  next?: Chapter
  onGo: (id: string, dir: 'next' | 'prev') => void
}) {
  const { ref, requestClose, onCancel } = useDialog(chapter !== null, onClose)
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
    bodyRef.current?.scrollTo({ top: 0 })
  }, [chapter])

  return (
    <>
      <dialog
        ref={ref}
        className={styles.sheet}
        onClose={onClose}
        onCancel={onCancel}
        onClick={(e) => {
          // A click on the backdrop lands on the dialog element itself
          if (e.target === e.currentTarget) requestClose()
        }}
        aria-labelledby="chapter-title"
      >
        {chapter && (
          // Keyed so stepping chapters replays the slide-in
          <div key={chapter.id} className={styles.sheetInner} data-dir={dir}>
            <div className={styles.sheetTop}>
              <span className={styles.grabber} aria-hidden="true" />
              <button type="button" className={styles.close} onClick={requestClose} aria-label="Close">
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
              <Reacts chapter={chapter.id} />
              <Comments chapter={chapter.id} />
            </div>
            <nav className={styles.sheetNav} aria-label="Chapters">
              {prev ? (
                <button type="button" onClick={() => onGo(prev.id, 'prev')} aria-label={`Previous: ${prev.title}`}>
                  <span aria-hidden="true">←</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={prev.object.src} alt="" draggable={false} />
                </button>
              ) : (
                <span />
              )}
              {next ? (
                <button type="button" onClick={() => onGo(next.id, 'next')} aria-label={`Next: ${next.title}`}>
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

/**
 * Reads text in the shape "Copy layout" gives (spot lines, and optionally a
 * "lights" line) back into editor moves for one layout.
 */
function parseLayout(text: string, fallback: Layout) {
  const named = text.match(/\b(narrow|wide) layout\b/)?.[1] ?? text.match(/lights (narrow|wide):/)?.[1]
  const layout = (named as Layout | undefined) ?? fallback
  const moves: Record<string, Move> = {}
  const num = '(-?[\\d.]+)'
  const line = new RegExp(`([\\w-]+):\\s*\\{\\s*x:\\s*${num},\\s*y:\\s*${num},\\s*w:\\s*${num},\\s*r:\\s*${num}`, 'g')
  for (const m of text.matchAll(line)) {
    const spot = ALL_SPOTS.find((s) => s.id === m[1])?.o[layout]
    if (!spot) continue
    const [x, y, w, r] = m.slice(2).map(Number)
    moves[m[1]] = { dx: x - spot.x, dy: y - spot.y, dw: w - spot.w, dr: r - spot.r, z: 0 }
  }
  let lights: [number, number][] | null = null
  const l = text.match(/lights (?:narrow|wide):\s*(\[[\s\S]*\]\])/)
  if (l) {
    try {
      const pts = JSON.parse(l[1])
      if (Array.isArray(pts) && pts.every((p) => Array.isArray(p) && p.length === 2)) lights = pts
    } catch {
      // Leave the lights alone
    }
  }
  return { layout, moves, lights }
}

function LayoutEditor({
  layout,
  moves,
  selected,
  adjust,
  reset,
  replace,
}: {
  layout: Layout
  moves: Record<string, Move>
  selected: string | null
  adjust: (id: string, change: { dr?: number; dw?: number }) => void
  reset: () => void
  replace: (layout: Layout, moves: Record<string, Move>) => void
}) {
  const [copied, setCopied] = useState<string | null>(null)
  const [open, setOpen] = useState(true)
  const [pasting, setPasting] = useState(false)
  const [pasted, setPasted] = useState('')
  const [pasteNote, setPasteNote] = useState<string | null>(null)

  const applyPaste = () => {
    const { layout: target, moves: next, lights } = parseLayout(pasted, layout)
    const count = Object.keys(next).length
    if (!count && !lights) {
      setPasteNote('Couldn’t find any layout lines in that.')
      return
    }
    replace(target, next)
    if (lights) {
      saveDraft(target, lights)
      window.dispatchEvent(new Event(LIGHTS_RESET_EVENT))
    }
    if (target !== layout) forceLayout(target)
    setPasteNote(`Showing the pasted ${target === 'narrow' ? 'phone' : 'big screen'} layout.`)
    setPasting(false)
    setPasted('')
  }
  const name = ALL_SPOTS.find((s) => s.id === selected)?.id
  const nudge = (change: { dr?: number; dw?: number }) => selected && adjust(selected, change)

  const copy = async () => {
    const text = `${layoutText(layout, moves)}\n${lightsText(layout)}`
    try {
      await navigator.clipboard.writeText(text)
      setCopied('Copied! Paste it to Claude.')
    } catch {
      setCopied(text)
    }
  }

  return (
    <div className={styles.editor} role="region" aria-label="Layout editor" data-no-pan data-collapsed={!open || undefined}>
      <div className={styles.editorHead}>
        <button
          type="button"
          className={styles.editorToggle}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? 'Collapse the layout editor' : 'Open the layout editor'}
        >
          {open ? '▾' : '▸'}
        </button>
        <strong>Layout editor</strong>
        <span className={styles.editorModes} role="group" aria-label="Which layout">
          <button type="button" aria-pressed={layout === 'narrow'} onClick={() => forceLayout('narrow')}>
            Phone
          </button>
          <button type="button" aria-pressed={layout === 'wide'} onClick={() => forceLayout('wide')}>
            Big screen
          </button>
        </span>
        {open && <span>{name ? `Selected: ${name}` : 'Tap or drag something'}</span>}
      </div>
      {open && (
        <>
      <p className={styles.editorHint}>
        Lights: drag the blue dots to bend the wire. Double-click a dot to add one after it; tap × to remove.
      </p>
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
        <button
          type="button"
          onClick={() => {
            reset()
            try {
              localStorage.removeItem(LIGHTS_DRAFT_KEY)
            } catch {
              // Nothing saved
            }
            window.dispatchEvent(new Event(LIGHTS_RESET_EVENT))
          }}
        >
          Reset
        </button>
        <button type="button" onClick={() => setPasting((p) => !p)} aria-expanded={pasting}>
          Paste layout
        </button>
        <button type="button" className={styles.editorPrimary} onClick={copy}>
          Copy layout
        </button>
      </div>
      {pasting && (
        <div className={styles.editorPaste}>
          <textarea
            className={styles.editorOut}
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            placeholder="Paste a copied layout here (spots and/or the lights line)"
            autoFocus
          />
          <button type="button" className={styles.editorPrimary} onClick={applyPaste} disabled={!pasted.trim()}>
            Show it
          </button>
        </div>
      )}
      {pasteNote && !pasting && <p>{pasteNote}</p>}
      {copied &&
        (copied.includes('\n') ? (
          <textarea className={styles.editorOut} readOnly value={copied} onFocus={(e) => e.target.select()} />
        ) : (
          <p>{copied}</p>
        ))}
        </>
      )}
    </div>
  )
}

/** A past year's card: a little moment with the card before its site opens in a new tab. */
function PastCardSheet({ card, onClose }: { card: BedLink | null; onClose: () => void }) {
  const { ref, requestClose, onCancel } = useDialog(card !== null, onClose)
  const year = card?.to.replace('/', '')

  return (
    <dialog
      ref={ref}
      className={styles.cardSheet}
      onClose={onClose}
      onCancel={onCancel}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose()
      }}
      aria-labelledby="past-card-title"
    >
      {card && (
        <div className={styles.cardSheetInner}>
          <button type="button" className={styles.close} onClick={requestClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className={styles.cardSheetArt}
            src={card.src}
            alt=""
            draggable={false}
            style={{ aspectRatio: card.aspect }}
          />
          <h2 id="past-card-title" className={styles.cardSheetTitle}>
            {year}
          </h2>
          <a className={styles.doorButton} href={card.to} target="_blank" rel="noopener">
            Open the {year} card ↗
          </a>
        </div>
      )}
    </dialog>
  )
}
