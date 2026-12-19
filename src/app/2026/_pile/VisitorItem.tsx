import styles from '../page.module.css'
import type { PileItem } from './types'

/** How a visitor's addition looks on the bed. */
export default function VisitorArt({ item }: { item: PileItem }) {
  if (item.kind === 'polaroid') {
    return (
      <span className={styles.polaroid}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.image} alt="" draggable={false} loading="lazy" />
        <span className={styles.polaroidCaption}>{item.text}</span>
        <span className={styles.from}>from {item.name}</span>
      </span>
    )
  }
  if (item.kind === 'tag') {
    return (
      <span className={styles.giftTag}>
        <span className={styles.giftTagText}>{item.text}</span>
        <span className={styles.from}>from {item.name}</span>
      </span>
    )
  }
  return (
    <span className={styles.visitorObject}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.cutout}
        src={item.image}
        alt=""
        draggable={false}
        loading="lazy"
        style={{ aspectRatio: item.aspect || 1 }}
      />
      <span className={styles.objectNote}>
        <strong>{item.name}</strong>
        {item.text && <span> {item.text}</span>}
      </span>
    </span>
  )
}

/** A plain-text description for screen readers. */
export function describe(item: PileItem) {
  const what = item.kind === 'polaroid' ? 'A photo' : item.kind === 'tag' ? 'A gift tag' : 'An object'
  return `${what} from ${item.name}${item.text ? `: ${item.text}` : ''}`
}
