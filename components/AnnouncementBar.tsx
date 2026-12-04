import styles from './AnnouncementBar.module.css';

export function AnnouncementBar() {
  return (
    <div className={styles.bar}>
      <p className={styles.text}>
        MADE-TO-ORDER • DELIVERY-ONLY (NO PICKUPS) • SHIPS NATIONWIDE VIA J&amp;T,
        GRABEXPRESS &amp; LALAMOVE
      </p>
    </div>
  );
}
