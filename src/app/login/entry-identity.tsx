"use client";

import { AxiaMark } from "@/components/axia-brand-logo";
import styles from "./identity.module.css";

export function EntryIdentity({ iconOnly = false }: { iconOnly?: boolean }) {
  return (
    <div dir="ltr" className={styles.identity} data-icon-only={iconOnly} aria-label={iconOnly ? "AXIA Legal" : undefined} role={iconOnly ? "img" : undefined}>
      <span className={styles.sign} aria-hidden="true">
        <AxiaMark className={styles.symbol} />
      </span>
      {!iconOnly && <span className={styles.wordmark} data-brand-wordmark>AXIA<span>Legal</span></span>}
    </div>
  );
}
