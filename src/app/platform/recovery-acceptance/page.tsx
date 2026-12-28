import type { Metadata } from "next";
import Link from "next/link";
import { resolvePlatformIdentity } from "@/lib/api/platform";
import { recoveryConfig, RECOVERY_DEVELOPER, RECOVERY_OFFICE, RECOVERY_REASON } from "@/lib/recovery-acceptance";
import { RecoveryAcceptanceEntry } from "@/components/recovery-acceptance-entry";
import { logout } from "@/app/login/actions";
import styles from "@/components/platform-workspace.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "اختبار استرداد مكتب B | AXIA Legal", robots: { index: false, follow: false } };
export default async function RecoveryAcceptancePage() {
  const config = recoveryConfig();
  const context = config ? await resolvePlatformIdentity(true, RECOVERY_DEVELOPER) : null;
  return <main dir="rtl" className={styles.shell}><div className={styles.container}>
    <header className={styles.header}><div><p className={styles.eyebrow}>AXIA LEGAL · RECOVERY ACCEPTANCE</p><h1>اختبار الاسترداد لمكتب B الاصطناعي</h1></div></header>
    {context?.ok && context.userId === RECOVERY_DEVELOPER ?
      <><p className="mb-4 text-sm leading-7">تجربة مؤقتة محددة لمكتب العرض B فقط؛ لا تغيّر بيانات المكتب ولا تسمح بإدارة المكاتب الأخرى.</p><RecoveryAcceptanceEntry state={context.state} officeId={RECOVERY_OFFICE} reason={RECOVERY_REASON} /></> :
      <section className={styles.surface}><h2>{!config ? "انتهت أو أغلقت بوابة الاختبار" : "الدخول بمطور مخوّل فقط"}</h2>{config ? <><p>يلزم حساب المطوّر المحدد والمصادقة بخطوتين. حساب المكتب العادي لا يمنح صلاحية الاختبار.</p><div className="mt-4 flex gap-3"><Link href="/login?next=/platform/recovery-acceptance" className={styles.button}>تسجيل الدخول</Link><form action={logout}><button className={styles.button} type="submit">تسجيل خروج الحساب الحالي</button></form></div></> : null}</section>}
  </div></main>;
}
