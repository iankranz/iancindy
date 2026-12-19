import styles from './page.module.css'

/** Illustrated stand-in for the Japan chapter: a Shinkansen ticket. */
export default function JapanTicket() {
  return (
    <span className={styles.ticket} aria-hidden="true">
      <span className={styles.ticketStripe} />
      <span className={styles.ticketBody}>
        <span className={styles.ticketMeta}>Shinkansen · Car 7 · Seat 12A</span>
        <span className={styles.ticketRoute}>TOKYO → KYOTO</span>
        <span className={styles.ticketFoot}>Japan, 2026</span>
      </span>
    </span>
  )
}
