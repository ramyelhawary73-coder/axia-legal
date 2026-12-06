import type { Metadata } from "next";
import Link from "next/link";
import { EntryIdentity } from "../entry-identity";
import styles from "../identity.module.css";

export const metadata: Metadata = {
  title: "مراجعة شعار AXIA Legal",
  robots: { index: false, follow: false },
};

export default function IdentityReview() {
  return (
    <main className={styles.review}>
      <header>
        <Link href="/login">الرجوع إلى واجهة الدخول</Link>
        <h1>شعار AXIA Legal</h1>
        <p>عارضة الميزان هي الخط الأفقي لحرف A، وتحت طرفيها الكفّتان. الرمز متاح وحده بحجم ٢٤ بكسل.</p>
      </header>
      <div className={styles.swatches}>
        {[{ className: styles.day, label: "نهاري" }, { className: styles.night, label: "ليلي" }].map(({ className, label }) => (
          <div key={label} className={className}>
            <small>{label}</small>
            <EntryIdentity />
            <EntryIdentity iconOnly />
          </div>
        ))}
      </div>
    </main>
  );
}
