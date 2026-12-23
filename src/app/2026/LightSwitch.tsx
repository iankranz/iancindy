'use client'

import { useSyncExternalStore } from 'react'
import styles from './page.module.css'

/**
 * A wall light switch: up = lights on (light mode), down = lights out (dark
 * mode). It starts from the device's setting (the script in page.tsx sets
 * html[data-theme] before paint); flipping it lasts for this visit only, so a
 * fresh visit inherits the device again. Only changes this visitor's view.
 */

const KEY = 'theme-2026'

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb)
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => obs.disconnect()
}

const isDark = () => document.documentElement.dataset.theme === 'dark'

export default function LightSwitch() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false)

  function flip() {
    const next = dark ? 'light' : 'dark'
    const html = document.documentElement
    // Fade the room for a moment, then drop the transitions so dragging stays snappy
    html.dataset.themeFade = ''
    html.dataset.theme = next
    window.setTimeout(() => delete html.dataset.themeFade, 400)
    try {
      sessionStorage.setItem(KEY, next)
    } catch {}
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={!dark}
      aria-label="Lights"
      className={styles.lightSwitch}
      data-off={dark || undefined}
      onClick={flip}
    >
      <span className={styles.switchScrew} aria-hidden="true" />
      <span className={styles.switchSlot} aria-hidden="true">
        <span className={styles.switchLever} />
      </span>
      <span className={styles.switchScrew} aria-hidden="true" />
    </button>
  )
}
