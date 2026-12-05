"use client";

import { Suspense, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpLeft, BriefcaseBusiness, CalendarDays, Eye, EyeOff, Files, SunMoon } from "lucide-react";
import { useTheme } from "next-themes";
import { login } from "@/app/login/actions";
import { AxiaBrandLogo } from "@/components/axia-brand-logo";
import styles from "./login.module.css";

const features = [
  { Icon: BriefcaseBusiness, title: "ملفات القضايا", description: "القضية والموكل والمستندات المرتبطة بها." },
  { Icon: CalendarDays, title: "الجلسات والمواعيد", description: "رول الجلسات والمهام المطلوب متابعتها." },
  { Icon: Files, title: "أرشيف المكتب", description: "عرض المستندات وتنزيلها من ملف القضية." },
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
        <div className={styles.headerActions}>
          <button type="button" className={styles.themeToggle} aria-label="تبديل المظهر" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
            <SunMoon size={19} aria-hidden="true" />
          </button>
          <Link href="/contact" className={styles.headerLink}>طلب عرض <ArrowUpLeft size={15} aria-hidden="true" /></Link>
        </div>
      </header>
      <main className={styles.main}>
        <Suspense fallback={<section className={styles.signIn} aria-busy="true"><h1>تسجيل الدخول</h1></section>}>
          <SignInPanel />
        </Suspense>

        <section className={styles.product} aria-labelledby="product-title">
          <div className={styles.productCopy}>
            <h2 id="product-title">مساحة عمل<br className={styles.desktopBreak} /> لمكتبك القانوني.</h2>
            <p>تابع القضايا والجلسات ومستندات المكتب من مكان واحد.</p>
          </div>
          <ul className={styles.features}>
            {features.map(({ Icon, title, description }) => (
              <li key={title}>
                <Icon size={21} strokeWidth={1.6} aria-hidden="true" />
                <div><h3>{title}</h3><p>{description}</p></div>
              </li>
            ))}
          </ul>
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
