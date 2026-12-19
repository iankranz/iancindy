import type { CSSProperties } from 'react'
import styles from './page.module.css'

/** Drawn stand-ins for chapters that have no object on the bed. */

const DISPLAY: CSSProperties = {
  fontFamily: 'var(--font-anybody), sans-serif',
  fontWeight: 900,
  fontStretch: '130%',
}
const BODY: CSSProperties = { fontFamily: 'var(--font-inter), system-ui, sans-serif', fontWeight: 600 }

/** Fantasy baseball (and football): a trading card */
export function FantasyCard() {
  return (
    <svg className={styles.memento} viewBox="0 0 200 280" aria-hidden="true">
      <rect width="200" height="280" rx="12" fill="#fff" />
      <rect x="10" y="10" width="180" height="200" rx="6" fill="#1d4fd8" />
      {/* Infield */}
      <path d="M100 60l60 60-60 60-60-60Z" fill="#c8874f" />
      <path d="M100 82l38 38-38 38-38-38Z" fill="#3a9a4a" />
      <circle cx="100" cy="120" r="8" fill="#c8874f" />
      {/* Baseball */}
      <circle cx="150" cy="52" r="22" fill="#fff" />
      <path d="M136 36c8 10 8 22 0 32M164 36c-8 10-8 22 0 32" fill="none" stroke="#e3170a" strokeWidth="2.5" />
      {/* Football */}
      <ellipse cx="52" cy="176" rx="26" ry="15" fill="#7a3e1c" transform="rotate(-30 52 176)" />
      <path d="M42 182l20-12M46 172l4 6M52 168l4 6M58 164l4 6" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <text x="100" y="242" fontSize="22" fill="#1a1a1a" textAnchor="middle" style={DISPLAY}>
        FANTASY
      </text>
      <text x="100" y="264" fontSize="12" fill="#555" textAnchor="middle" style={BODY}>
        League champs (we hope)
      </text>
    </svg>
  )
}

/** Film photography: a roll of 35mm film */
export function FilmRoll() {
  const holes = Array.from({ length: 6 }, (_, i) => 150 + i * 22)
  return (
    <svg className={styles.memento} viewBox="0 0 300 170" aria-hidden="true">
      {/* Film leader */}
      <path d="M120 60H286l10 12v38H120Z" fill="#3a2a1a" />
      {holes.map((x) => (
        <g key={x}>
          <rect x={x} y="64" width="10" height="7" rx="1.5" fill="#f6f5f2" />
          <rect x={x} y="99" width="10" height="7" rx="1.5" fill="#f6f5f2" />
        </g>
      ))}
      {/* Canister */}
      <rect x="40" y="8" width="34" height="16" rx="4" fill="#2b2b2b" />
      <rect x="14" y="20" width="110" height="130" rx="12" fill="#ffd400" />
      <rect x="14" y="56" width="110" height="58" fill="#1a1a1a" />
      <rect x="14" y="144" width="110" height="14" rx="5" fill="#2b2b2b" />
      <text x="69" y="96" fontSize="30" fill="#ffd400" textAnchor="middle" style={DISPLAY}>
        400
      </text>
      <text x="69" y="44" fontSize="13" fill="#1a1a1a" textAnchor="middle" style={BODY}>
        35mm · 36 exp
      </text>
      <text x="69" y="134" fontSize="12" fill="#1a1a1a" textAnchor="middle" style={BODY}>
        so back
      </text>
    </svg>
  )
}
