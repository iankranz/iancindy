import type { CSSProperties, ReactNode } from 'react'
import JapanTicket from './JapanTicket'
import styles from './page.module.css'

/**
 * Drawn keepsakes, one per chapter, so they stay sharp at any size.
 * Each is an SVG; text inside uses the page's fonts.
 */

const DISPLAY: CSSProperties = {
  fontFamily: 'var(--font-anybody), sans-serif',
  fontWeight: 900,
  fontStretch: '130%',
}
const BODY: CSSProperties = { fontFamily: 'var(--font-inter), system-ui, sans-serif', fontWeight: 600 }
const HAND: CSSProperties = { fontFamily: 'var(--font-hand), cursive', fontWeight: 600 }

function Art({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  return (
    <svg className={styles.memento} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {children}
    </svg>
  )
}

/** Iceland: a baggage tag for Keflavík */
function IcelandTag() {
  return (
    <Art w={300} h={150}>
      <path d="M34 0H288a12 12 0 0 1 12 12V138a12 12 0 0 1-12 12H34L0 116V34Z" fill="#fffaf0" />
      <path d="M34 0H288a12 12 0 0 1 12 12V36H0V34Z" fill="#1c4f8c" />
      <circle cx="22" cy="75" r="9" fill="#f6f5f2" stroke="#c9a227" strokeWidth="4" />
      <text x="48" y="25" fontSize="15" fill="#fff" letterSpacing="2" style={BODY}>
        BAGGAGE · REYKJAVÍK
      </text>
      <text x="46" y="114" fontSize="66" fill="#1a1a1a" style={DISPLAY}>
        KEF
      </text>
      <text x="48" y="138" fontSize="13" fill="#1c4f8c" style={BODY}>
        Iceland · 2026
      </text>
      {/* Northern lights */}
      <path d="M208 120c14-30 28-52 44-62s26-8 34-4" fill="none" stroke="#2fbf71" strokeWidth="7" strokeLinecap="round" />
      <path d="M200 132c18-26 36-44 54-50s24-2 32 2" fill="none" stroke="#33c2c9" strokeWidth="6" strokeLinecap="round" />
      <path d="M216 108c10-22 22-38 34-44" fill="none" stroke="#a6e36b" strokeWidth="4" strokeLinecap="round" />
    </Art>
  )
}

/** Engagement: an open ring box */
function RingBox() {
  return (
    <Art w={200} h={180}>
      <rect x="30" y="8" width="140" height="74" rx="14" fill="#a5101a" />
      <rect x="40" y="18" width="120" height="56" rx="10" fill="#e04a4f" />
      <path d="M44 30c20 10 92 10 112 0" fill="none" stroke="#f07a7e" strokeWidth="3" strokeLinecap="round" />
      <circle cx="100" cy="78" r="27" fill="none" stroke="#e8b931" strokeWidth="9" />
      <path d="M86 52l14-16 14 16-14 14z" fill="#e6f7ff" stroke="#8cc7d9" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M86 52h28M100 36v30" stroke="#b9e3f0" strokeWidth="1.5" />
      <rect x="22" y="92" width="156" height="80" rx="14" fill="#8f0d15" />
      <rect x="30" y="84" width="140" height="28" rx="10" fill="#6d0910" />
      <path d="M60 98h80" stroke="#4d050a" strokeWidth="4" strokeLinecap="round" />
      {/* Sparkles */}
      <path d="M150 34l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="#ffd400" />
      <path d="M48 46l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#ffd400" />
    </Art>
  )
}

/** Kilimanjaro: a summit pennant */
function SummitPennant() {
  return (
    <Art w={340} h={190}>
      <rect x="0" y="0" width="14" height="190" rx="4" fill="#6b4a2b" />
      <path d="M14 4L336 95 14 186Z" fill="#1f5e3a" />
      <path d="M40 150l34-46 18 22 14-18 30 42Z" fill="#fff" opacity="0.9" />
      <text x="34" y="78" fontSize="23" fill="#fff" style={DISPLAY}>
        KILIMANJARO
      </text>
      <text x="38" y="100" fontSize="13" fill="#ffd400" style={BODY}>
        Uhuru Peak · 5,895 m
      </text>
    </Art>
  )
}

/** Weddings: a bottle of champagne */
function Champagne() {
  return (
    <Art w={380} h={130}>
      <path d="M118 30c40-6 62-8 92-8h126a20 20 0 0 1 20 20v46a20 20 0 0 1-20 20H210c-30 0-52-2-92-8Z" fill="#1f3b2c" />
      <rect x="40" y="46" width="86" height="38" rx="8" fill="#1f3b2c" />
      <rect x="10" y="42" width="78" height="46" rx="8" fill="#e8b931" />
      <path d="M22 50v30M36 50v30M50 50v30M64 50v30" stroke="#c99a1c" strokeWidth="3" />
      <rect x="226" y="28" width="104" height="74" rx="6" fill="#fff6e0" />
      <text x="278" y="62" fontSize="17" fill="#1f3b2c" textAnchor="middle" style={DISPLAY}>
        CHEERS
      </text>
      <text x="278" y="84" fontSize="12" fill="#a5101a" textAnchor="middle" letterSpacing="2" style={BODY}>
        MMXXVI
      </text>
      <path d="M140 38c20-4 40-6 70-6" fill="none" stroke="#3d6b52" strokeWidth="4" strokeLinecap="round" />
      <circle cx="0" cy="0" r="0" />
    </Art>
  )
}

/** Field day birthday: a first-place rosette */
function Rosette() {
  const petals = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2
    const r = i % 2 ? 84 : 98
    return `${(110 + r * Math.cos(a)).toFixed(1)},${(104 + r * Math.sin(a)).toFixed(1)}`
  }).join(' ')
  return (
    <Art w={220} h={300}>
      <path d="M78 170h44v126l-22-18-22 18Z" fill="#1d4fd8" transform="rotate(12 100 170)" />
      <path d="M98 170h44v126l-22-18-22 18Z" fill="#3b6cf0" transform="rotate(-12 120 170)" />
      <polygon points={petals} fill="#1d4fd8" />
      <circle cx="110" cy="104" r="80" fill="#3b6cf0" />
      <circle cx="110" cy="104" r="66" fill="#fff" />
      <text x="110" y="104" fontSize="42" fill="#1d4fd8" textAnchor="middle" style={DISPLAY}>
        1ST
      </text>
      <text x="110" y="126" fontSize="14" fill="#1a1a1a" textAnchor="middle" style={BODY}>
        Field day
      </text>
      <text x="110" y="143" fontSize="14" fill="#1a1a1a" textAnchor="middle" style={BODY}>
        birthday
      </text>
    </Art>
  )
}

/** Band practice: a record sliding out of its sleeve */
function Record() {
  return (
    <Art w={300} h={260}>
      <circle cx="210" cy="100" r="88" fill="#111" />
      <circle cx="210" cy="100" r="68" fill="none" stroke="#2a2a2a" strokeWidth="2" />
      <circle cx="210" cy="100" r="52" fill="none" stroke="#2a2a2a" strokeWidth="2" />
      <circle cx="210" cy="100" r="26" fill="#e3170a" />
      <circle cx="210" cy="100" r="4" fill="#f6f5f2" />
      <rect x="0" y="20" width="220" height="220" fill="#f3e27a" />
      <circle cx="70" cy="92" r="34" fill="#e3170a" />
      <rect x="96" y="64" width="90" height="10" rx="5" fill="#1a1a1a" />
      <rect x="96" y="84" width="70" height="10" rx="5" fill="#1a1a1a" />
      <text x="18" y="194" fontSize="12" fill="#1a1a1a" style={BODY}>
        Live from the living room
      </text>
      <text x="18" y="222" fontSize="21" fill="#1a1a1a" style={DISPLAY}>
        Band practice
      </text>
    </Art>
  )
}

/** Florida: a postcard */
function Postcard() {
  return (
    <Art w={420} h={260}>
      <rect width="420" height="260" fill="#fff" />
      <rect x="12" y="12" width="396" height="236" fill="#19a7b8" />
      <circle cx="330" cy="70" r="34" fill="#ffd400" />
      <path d="M12 180c40-14 80 14 120 0s80-14 120 0 80 14 120 0 36-8 36-8v76H12Z" fill="#0e7d93" />
      <path d="M12 206c40-12 80 12 120 0s80-12 120 0 80 12 120 0 36-6 36-6v48H12Z" fill="#f4d9a6" />
      {/* Palm tree */}
      <path d="M268 210c-4-40 2-80 18-110" fill="none" stroke="#7a4e2a" strokeWidth="9" strokeLinecap="round" />
      <path d="M286 100c-20-16-44-14-58-4 18-4 36 2 48 12M286 100c4-22 22-34 42-32-16 6-28 18-32 34M286 100c22-6 42 4 50 20-16-10-34-12-48-6M286 100c-18 2-34 18-36 34 10-14 24-24 38-26" fill="#2e8b3e" />
      <text x="28" y="48" fontSize="24" fill="#fff" style={HAND}>
        Greetings from
      </text>
      <text x="24" y="150" fontSize="60" fill="#ffd400" stroke="#1a1a1a" strokeWidth="2" paintOrder="stroke" style={DISPLAY}>
        FLORIDA
      </text>
    </Art>
  )
}

/** Decor: a plate of cookies */
function Cookies() {
  const cookie = (cx: number, cy: number, r: number) => (
    <g key={`${cx}-${cy}`}>
      <circle cx={cx} cy={cy} r={r} fill="#d39a5a" />
      <circle cx={cx} cy={cy} r={r - 3} fill="#e0ab6c" />
      {[
        [-0.4, -0.3],
        [0.3, -0.4],
        [0.1, 0.2],
        [-0.3, 0.4],
        [0.5, 0.3],
      ].map(([dx, dy], i) => (
        <circle key={i} cx={cx + dx * r} cy={cy + dy * r} r={r * 0.11} fill="#5b3a1e" />
      ))}
    </g>
  )
  return (
    <Art w={200} h={130}>
      <ellipse cx="100" cy="70" rx="96" ry="56" fill="#fff" />
      <ellipse cx="100" cy="70" rx="74" ry="40" fill="none" stroke="#e6e3dc" strokeWidth="3" />
      {cookie(70, 70, 30)}
      {cookie(126, 62, 30)}
      {cookie(104, 88, 28)}
    </Art>
  )
}

const ART: Record<string, () => ReactNode> = {
  'iceland-tag': IcelandTag,
  'ring-box': RingBox,
  'summit-pennant': SummitPennant,
  champagne: Champagne,
  rosette: Rosette,
  record: Record,
  'japan-ticket': JapanTicket,
  postcard: Postcard,
  cookies: Cookies,
}

export default function Memento({ art }: { art: string }) {
  const Draw = ART[art]
  return Draw ? <Draw /> : null
}
