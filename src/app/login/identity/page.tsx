import type { Metadata } from "next";
import Link from "next/link";
import { EntryIdentity, type IdentityDirection } from "../entry-identity";
import styles from "../identity.module.css";

export const metadata: Metadata = {
  title: "مراجعة هوية AXIA Legal",
  robots: { index: false, follow: false },
};

const directions: { id: IdentityDirection; title: string; description: string }[] = [
  { id: "axis", title: "المحور", description: "حرف A هندسي بخط نحاسي يوحّد أجزاء العلامة. ده الاتجاه المطبّق على صفحة الدخول للمقارنة." },
  { id: "ledger", title: "السجل", description: "صفحتان متداخلتان ورمز نقطة، مع حروف AXIA بطابع تحريري." },
];

export default function IdentityReview() {
  return (
    <main className={styles.review}>
      <header>
        <Link href="/login">الرجوع إلى واجهة الدخول</Link>
        <h1>اتجاهان لهوية AXIA Legal</h1>
      </header>
      {directions.map(({ id, title, description }) => (
        <section className={styles.direction} key={id} aria-labelledby={id}>
          <h2 id={id}>{title}</h2>
          <p>{description}</p>
          <div className={styles.swatches}>
            {[{ className: styles.day, label: "نهاري" }, { className: styles.night, label: "ليلي" }].map(({ className, label }) => (
              <div key={label} className={className}>
                <small>{label}</small>
                <EntryIdentity direction={id} />
                <EntryIdentity direction={id} compact />
              </div>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
