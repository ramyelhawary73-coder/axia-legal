"use client";

import { Suspense, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpLeft, BriefcaseBusiness, CalendarDays, Eye, EyeOff, Files, SunMoon, UsersRound, ClipboardList, BookOpen, Wallet, BookOpenCheck, ChartNoAxesCombined, ShieldCheck, UserRoundCog, LayoutDashboard } from "lucide-react";
import { useTheme } from "next-themes";
import { login } from "@/app/login/actions";
import { AxiaBrandLogo } from "@/components/axia-brand-logo";
import styles from "./login.module.css";

const features = [
  { Icon: LayoutDashboard, title: "نظرة عامة", description: "شوف مواعيد اليوم والمهام المفتوحة وحالة العمل في المكتب." },
  { Icon: BriefcaseBusiness, title: "القضايا والملفات", description: "احتفظ بتفاصيل القضية واربطها بالموكل والجلسات والمستندات." },
  { Icon: CalendarDays, title: "الجلسات والتقويم", description: "رتّب رول الجلسات وتابع المواعيد والقرارات من التقويم." },
  { Icon: UsersRound, title: "الموكلون والتوكيلات", description: "نظّم بيانات الموكلين وسجّل التوكيلات المرتبطة بملفاتهم." },
  { Icon: ClipboardList, title: "المهام وقلم المحضرين", description: "وزّع المهام وتابع ما يحتاج إجراءً من فريق المكتب." },
  { Icon: Files, title: "العقود والمستندات", description: "احفظ المستند مع القضية واعرضه أو نزّله من الأرشيف." },
  { Icon: Wallet, title: "المالية والأتعاب", description: "تابع الأتعاب والدفعات والسجلات المالية للمكتب." },
  { Icon: BookOpen, title: "المكتبة وأحكام النقض", description: "ارجع إلى المصادر القانونية المتاحة أثناء تجهيز الملف." },
  { Icon: BookOpenCheck, title: "راجح", description: "مساعد للبحث القانوني ومراجعة المصادر ضمن عمل المحامي." },
  { Icon: UserRoundCog, title: "فريق العمل والمتدربون", description: "تابع أعضاء المكتب والأدوار المرتبطة بعمل الفريق." },
  { Icon: ChartNoAxesCombined, title: "التقارير والإحصائيات", description: "راجع مؤشرات العمل والتقارير من داخل مساحة المكتب." },
  { Icon: ShieldCheck, title: "إدارة المكتب", description: "راجع بيانات المكتب والأدوار الممنوحة لأعضائه." },
];

function Brand() {
  return (
    <div className={styles.brand}>
      <AxiaBrandLogo mode="mark" size="md" />
      <span dir="ltr" data-brand-wordmark>AXIA <strong>Legal</strong></span>
    </div>
  );
}

function LoginSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={styles.submit}>
      {pending ? "جارٍ تسجيل الدخول…" : "تسجيل الدخول"}
    </button>
  );
}

function sanitizeNextPath(raw: string | null): string {
  return raw?.startsWith("/") && !raw.startsWith("//") ? raw : "/";
}

function SignInPanel() {
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const error = searchParams.get("error");
  const errorMessage = error === "missing_credentials"
    ? "أدخل البريد الإلكتروني المهني وكلمة المرور."
    : error === "invalid_credentials"
      ? "تعذر تسجيل الدخول. راجع البريد الإلكتروني وكلمة المرور."
      : null;

  return (
    <section id="sign-in" className={styles.signIn} aria-labelledby="sign-in-title">
      <h1 id="sign-in-title">تسجيل الدخول</h1>
      <p className={styles.intro}>ادخل إلى مساحة عمل مكتبك.</p>

      <form action={login} className={styles.form}>
        <input type="hidden" name="next" value={sanitizeNextPath(searchParams.get("next"))} />
        {errorMessage && <p role="alert" className={styles.error}>{errorMessage}</p>}
        <div className={styles.field}>
          <label htmlFor="login-email">البريد الإلكتروني المهني</label>
          <input id="login-email" type="email" name="email" autoComplete="username" dir="ltr" required />
        </div>
        <div className={styles.field}>
          <label htmlFor="login-password">كلمة المرور</label>
          <div className={styles.password}>
            <input id="login-password" type={showPassword ? "text" : "password"} name="password" autoComplete="current-password" dir="ltr" required />
            <button
              type="button"
              className={styles.passwordToggle}
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
              aria-controls="login-password"
            >
              {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
            </button>
          </div>
        </div>
        <LoginSubmitButton />
      </form>

      <p className={styles.help}><Link href="/support">تحتاج مساعدة في الدخول؟</Link></p>
    </section>
  );
}

export default function LoginPage() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <div className={styles.portal}>
      <header className={styles.header}>
        <Brand />
        <nav aria-label="استكشف AXIA" className={styles.productNav}>
          <a href="#product-tour">جولة في النظام</a>
          <a href="#capabilities">الإمكانات</a>
          <a href="#workspace-access">الخصوصية والصلاحيات</a>
        </nav>
        <div className={styles.headerActions}>
          <button type="button" className={styles.themeToggle} aria-label="تبديل المظهر" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
            <SunMoon size={19} aria-hidden="true" />
          </button>
          <Link href="/contact" className={styles.headerLink}>طلب عرض <ArrowUpLeft size={15} aria-hidden="true" /></Link>
        </div>
      </header>
      <main>
        <div className={styles.main}>
          <Suspense fallback={<section className={styles.signIn} aria-busy="true"><h1>تسجيل الدخول</h1></section>}>
            <SignInPanel />
          </Suspense>

          <section className={styles.product} aria-labelledby="product-title">
            <div className={styles.productCopy}>
              <p className={styles.category}>منصة إدارة مكاتب المحاماة</p>
              <h2 id="product-title">من أول قيد القضية<br className={styles.desktopBreak} /> لآخر جلسة.</h2>
              <p>تابع القضايا والجلسات، ونسّق عمل الفريق، وارجع لمستندات كل ملف من مساحة عمل واحدة.</p>
            </div>
            <div className={styles.productActions}>
              <a href="#product-tour" className={styles.watchLink}>شاهد جولة النظام</a>
              <Link href="/contact" className={styles.lightLink}>اطلب عرضًا لمكتبك <ArrowUpLeft size={16} aria-hidden="true" /></Link>
            </div>
          </section>
        </div>

        <section id="product-tour" className={styles.tour} aria-labelledby="tour-title">
          <div className={styles.tourCopy}>
            <h2 id="tour-title">جولة في يوم العمل</h2>
            <p>شوف إزاي يبدأ العمل من ملف القضية، ويمر بمراجعة الجلسات والمواعيد، ويوصل للمستند المطلوب من الأرشيف.</p>
            <p className={styles.tourNote}>٢٠ ثانية · عرض مرئي ببيانات وهمية</p>
          </div>
          <video className={styles.video} controls playsInline preload="none" poster="/product/axia-tour-poster.webp" aria-label="جولة مرئية في AXIA Legal بالقضايا والجلسات والمستندات" aria-describedby="tour-transcript">
            <source src="/product/axia-tour.mp4" type="video/mp4" />
            متصفحك لا يدعم تشغيل الفيديو. <a href="/product/axia-tour.mp4">افتح ملف الجولة</a>
          </video>
          <details id="tour-transcript" className={styles.transcript}>
            <summary>محتوى الجولة مكتوبًا</summary>
            <ol>
              <li>افتح ملف القضية للوصول للموكل والمذكرة والمستندات المرتبطة.</li>
              <li>راجع رول الجلسات ورتّب المواعيد والمهام المرتبطة بالقضية.</li>
              <li>اعرض المستند المطلوب من الأرشيف أو نزّله من ملف القضية.</li>
            </ol>
          </details>
        </section>

        <section id="capabilities" className={styles.catalog} aria-labelledby="capabilities-title">
          <h2 id="capabilities-title">كل قسم في مكانه</h2>
          <ul className={styles.features}>
            {features.map(({ Icon, title, description }) => (
              <li key={title}>
                <Icon size={23} strokeWidth={1.6} aria-hidden="true" />
                <div><h3>{title}</h3><p>{description}</p></div>
              </li>
            ))}
          </ul>
        </section>

        <section id="workspace-access" className={styles.access} aria-labelledby="access-title">
          <div>
            <h2 id="access-title">مساحة خاصة لكل مكتب</h2>
            <p>الوصول للقضايا والمستندات مرتبط بالمكتب وصلاحية الحساب. تقدر تراجع تفاصيل التعامل مع البيانات في صفحة الخصوصية.</p>
          </div>
          <Link href="/privacy">اقرأ سياسة الخصوصية <ArrowUpLeft size={16} aria-hidden="true" /></Link>
        </section>
      </main>
      <footer className={styles.footer}>
        <span dir="ltr">AXIA Legal</span>
        <nav aria-label="روابط AXIA">
          <Link href="/support">الدعم الفني</Link>
          <Link href="/privacy">الخصوصية</Link>
          <Link href="/install" prefetch={false}>تثبيت التطبيق</Link>
        </nav>
      </footer>
    </div>
  );
}
