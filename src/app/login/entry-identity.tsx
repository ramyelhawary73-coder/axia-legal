import styles from "./identity.module.css";

export type IdentityDirection = "axis" | "ledger";

export function EntryIdentity({ direction, compact = false }: { direction: IdentityDirection; compact?: boolean }) {
  return (
    <div dir="ltr" className={styles.identity} data-direction={direction} data-compact={compact}>
      <span className={styles.sign} aria-hidden="true"><i /><i /><i /></span>
      <span className={styles.wordmark} data-brand-wordmark>AXIA<span>Legal</span></span>
    </div>
  );
}
