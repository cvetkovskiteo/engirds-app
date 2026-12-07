import styles from './buyer.module.css';

/** Calm skin for public buyer pages: no world, no HUD, no sound. Fast on a phone. */
export default function BuyerLayout({ children }: { children: React.ReactNode }) {
  return <div className={styles.calm}>{children}</div>;
}
