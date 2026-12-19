'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import styles from '../page.module.css'
import { cutOut, loadSegmenter, stickerCrop } from './cutout'
import { encode, loadPhoto, squareCrop } from './images'
import { LIMITS, type PileItem } from './types'

type Kind = PileItem['kind']

const KINDS: { id: Kind; label: string }[] = [
  { id: 'polaroid', label: 'Polaroid' },
  { id: 'tag', label: 'Gift tag' },
  { id: 'object', label: 'Object' },
]

const NAME_KEY = 'holiday2026:name'

/** The "add yours" sheet: a polaroid, a gift tag, or a cut-out object. */
export default function AddToPile({
  open,
  onClose,
  onAdded,
}: {
  open: boolean
  onClose: () => void
  onAdded: (item: PileItem) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [kind, setKind] = useState<Kind>('polaroid')
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [photo, setPhotoCanvas] = useState<HTMLCanvasElement | null>(null)
  const [result, setResultCanvas] = useState<HTMLCanvasElement | null>(null)
  // Preview URLs, made once per image rather than on every keystroke
  const [photoUrl, setPhotoUrl] = useState('')
  const [resultUrl, setResultUrl] = useState('')
  const setPhoto = (c: HTMLCanvasElement | null) => {
    setPhotoCanvas(c)
    setPhotoUrl(c ? c.toDataURL('image/jpeg', 0.85) : '')
  }
  const setResult = (c: HTMLCanvasElement | null) => {
    setResultCanvas(c)
    setResultUrl(c ? c.toDataURL(kind === 'object' ? 'image/png' : 'image/jpeg', 0.85) : '')
  }
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      d.showModal()
      // Restore the name they used last time
      setName((n) => n || localStorage.getItem(NAME_KEY) || '')
    }
    if (!open && d.open) d.close()
  }, [open])

  const reset = () => {
    setText('')
    setPhoto(null)
    setResult(null)
    setBusy(null)
    setError(null)
  }

  const pickKind = (k: Kind) => {
    setKind(k)
    setPhoto(null)
    setResult(null)
    setError(null)
    // Start fetching the cut-out tool while they find their object
    if (k === 'object') loadSegmenter().catch(() => {})
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setError(null)
    setResult(null)
    setBusy('Loading your photo…')
    try {
      const c = await loadPhoto(file, kind === 'object' ? 1024 : 1600)
      setPhoto(c)
      if (kind === 'polaroid') setResult(squareCrop(c, 1000))
    } catch {
      setError('Couldn’t open that photo. Try another one?')
    } finally {
      setBusy(null)
    }
  }

  const onTapObject = async (e: React.MouseEvent<HTMLImageElement>) => {
    if (!photo || busy) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    setError(null)
    setBusy('Cutting it out…')
    try {
      const cut = await cutOut(photo, x, y)
      if (cut) setResult(cut)
      else setError('Couldn’t find an object there. Try tapping right in the middle of it.')
    } catch {
      setError('The cut-out tool didn’t load. You can use the whole photo instead.')
    } finally {
      setBusy(null)
    }
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    const form = new FormData(e.currentTarget)
    form.set('kind', kind)
    form.set('name', name.trim())
    form.set('text', text.trim())
    if (kind !== 'tag') {
      if (!result) {
        setError(kind === 'polaroid' ? 'Choose a photo first.' : 'Snap your object, then tap it.')
        return
      }
      form.set('image', await encode(result, kind === 'object'), 'image')
      form.set('aspect', String(result.width / result.height))
    }
    setBusy('Dropping it on the bed…')
    setError(null)
    try {
      const res = await fetch('/api/pile', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Something went wrong')
      localStorage.setItem(NAME_KEY, name.trim())
      reset()
      if (data.item) onAdded(data.item)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Try again?')
    } finally {
      setBusy(null)
    }
  }

  const textLabel = kind === 'polaroid' ? 'Caption' : kind === 'tag' ? 'Your message' : 'Why this? (optional)'
  const textPlaceholder =
    kind === 'polaroid'
      ? 'our trip to Lisbon!'
      : kind === 'tag'
        ? 'Congrats on the engagement!!'
        : 'survived a year of 6am stand-ups'

  return (
    <dialog
      ref={ref}
      className={styles.sheet}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      aria-labelledby="add-title"
    >
      <form className={styles.sheetInner} onSubmit={submit}>
        <div className={styles.sheetTop}>
          <span className={styles.grabber} aria-hidden="true" />
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className={styles.sheetBody}>
          <h2 id="add-title" className={styles.addTitle}>
            Add to the pile
          </h2>
          <p className={styles.addIntro}>Everyone who visits will see it. Ian &amp; Cindy can take things down.</p>

          <div className={styles.kinds} role="group" aria-label="What are you adding?">
            {KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                aria-pressed={kind === k.id}
                className={styles.kind}
                onClick={() => pickKind(k.id)}
              >
                {k.label}
              </button>
            ))}
          </div>

          <div className={styles.addPreview}>
            {kind === 'tag' && (
              <span className={`${styles.giftTag} ${styles.previewTag}`}>
                <span className={styles.giftTagText}>{text || textPlaceholder}</span>
                <span className={styles.from}>from {name || 'you'}</span>
              </span>
            )}

            {kind === 'polaroid' &&
              (result ? (
                <span className={`${styles.polaroid} ${styles.previewPolaroid}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={resultUrl} alt="Your photo" />
                  <span className={styles.polaroidCaption}>{text || textPlaceholder}</span>
                  <span className={styles.from}>from {name || 'you'}</span>
                </span>
              ) : (
                <PhotoPicker label="Choose a photo" onFile={onFile} />
              ))}

            {kind === 'object' && !photo && (
              <PhotoPicker
                label="Snap or choose your object"
                hint="One thing that sums up your 2026. A plain background works best."
                onFile={onFile}
              />
            )}
            {kind === 'object' && photo && !result && (
              <div className={styles.tapWrap}>
                <p className={styles.tapHint}>Tap your object</p>
                {/* Keyboard users can pick "Use the whole photo" below instead */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className={styles.tapPhoto}
                  src={photoUrl}
                  alt="Your photo. Tap the object to cut it out."
                  onClick={onTapObject}
                />
                <button type="button" className={styles.linkButton} onClick={() => setResult(stickerCrop(photo))}>
                  Use the whole photo instead
                </button>
              </div>
            )}
            {kind === 'object' && photo && result && (
              <div className={styles.cutPreview}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.cutout} src={resultUrl} alt="Your cut-out object" />
                <button type="button" className={styles.linkButton} onClick={() => setResult(null)}>
                  Not quite? Tap again
                </button>
              </div>
            )}
          </div>

          {busy && (
            <p className={styles.addStatus} role="status">
              {busy}
            </p>
          )}
          {error && (
            <p className={styles.addError} role="alert">
              {error}
            </p>
          )}

          <label className={styles.fieldLabel} htmlFor="pile-text">
            {textLabel}
          </label>
          {kind === 'tag' ? (
            <textarea
              id="pile-text"
              className={styles.field}
              rows={3}
              maxLength={LIMITS.text}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={textPlaceholder}
              required
            />
          ) : (
            <input
              id="pile-text"
              className={styles.field}
              maxLength={kind === 'polaroid' ? 60 : LIMITS.text}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={textPlaceholder}
              required={kind === 'polaroid'}
            />
          )}
          <label className={styles.fieldLabel} htmlFor="pile-name">
            Your name
          </label>
          <input
            id="pile-name"
            className={styles.field}
            maxLength={LIMITS.name}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="given-name"
            required
          />
          {/* Left empty by people; bots fill it in */}
          <input className={styles.honeypot} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        </div>
        <div className={styles.sheetNav}>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={styles.primary} disabled={Boolean(busy)}>
            Drop it on the bed
          </button>
        </div>
      </form>
    </dialog>
  )
}

function PhotoPicker({
  label,
  hint,
  onFile,
}: {
  label: string
  hint?: string
  onFile: (f: File | undefined) => void
}) {
  return (
    <label className={styles.picker}>
      <input
        type="file"
        accept="image/*"
        className={styles.visuallyHidden}
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true">
        <path
          d="M4 8h3l2-3h6l2 3h3v11H4z M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
      <span className={styles.pickerLabel}>{label}</span>
      {hint && <span className={styles.pickerHint}>{hint}</span>}
    </label>
  )
}
