"use client";

import { useId } from "react";
import { AxiaSymbolSvg } from "@/components/axia-brand-logo";
import styles from "./identity.module.css";

export function EntryIdentity({ iconOnly = false }: { iconOnly?: boolean }) {
  const symbolId = useId();
  return (
    <div dir="ltr" className={styles.identity} data-icon-only={iconOnly} aria-label={iconOnly ? "AXIA Legal" : undefined} role={iconOnly ? "img" : undefined}>
      <span className={styles.sign} aria-hidden="true">
        <AxiaSymbolSvg className={styles.symbol} idPrefix={symbolId} />
      </span>
      {!iconOnly && <span className={styles.wordmark} data-brand-wordmark>AXIA<span>Legal</span></span>}
    </div>
  );
}
