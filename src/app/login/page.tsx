"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import localFont from "next/font/local";
import { useSearchParams } from "next/navigation";
import { ArrowUpLeft, BriefcaseBusiness, CalendarDays, Eye, EyeOff, Files, SunMoon, UsersRound, ClipboardList, BookOpen, Wallet, BookOpenCheck, ChartNoAxesCombined, ChevronDown, ShieldCheck, UserRoundCog, LayoutDashboard } from "lucide-react";
import { useTheme } from "next-themes";
import { useAuthCaptcha } from "@/components/auth-captcha-field";
import { login } from "@/app/login/actions";
import { PwaInstallButton } from "@/components/pwa-install-promotion";
import { RAJIH_BRAND_AR } from "@/lib/rajih/brand";
import { EntryIdentity } from "./entry-identity";
import styles from "./login.module.css";
import sceneStyles from "./archive-scene.module.css";

const headingFont = localFont({ src: "./fonts/NotoKufiArabic-Bold.ttf", variable: "--axia-heading", display: "swap" });

const features = [
  { Icon: LayoutDashboard, title: "نظرة عامة", description: "شوف مواعيد اليوم والمهام المفتوحة وحالة العمل في المكتب.", steps: ["راجع مؤشرات العمل عند فتح مساحة المكتب.", "افتح سجل القضايا أو جلسات اليوم من الصفحة."] },
  { Icon: BriefcaseBusiness, title: "القضايا والملفات", description: "احتفظ بتفاصيل القضية واربطها بالموكل والجلسات والمستندات.", steps: ["افتح سجل القضايا واختر الملف المطلوب.", "راجع بيانات القضية والموكل والمستندات المرتبطة بها."] },
  { Icon: CalendarDays, title: "الجلسات والتقويم", description: "رتّب رول الجلسات وتابع المواعيد والقرارات من التقويم.", steps: ["افتح التقويم وحدد اليوم المطلوب.", "راجع موعد الجلسة والقضية، وحدّث الموعد حسب صلاحيتك."] },
  { Icon: UsersRound, title: "الموكلون والتوكيلات", description: "نظّم بيانات الموكلين وسجّل التوكيلات المرتبطة بملفاتهم.", steps: ["افتح سجل الموكلين واختر الموكل.", "راجع بيانات التواصل والتوكيلات المرتبطة به."] },
  { Icon: ClipboardList, title: "المهام وقلم المحضرين", description: "وزّع المهام وتابع ما يحتاج إجراءً من فريق المكتب.", steps: ["أنشئ مهمة مرتبطة بالقضية وحدد موعدها والمسؤول عنها.", "تابع المهمة من سجل المهام وحدّث حالتها."] },
  { Icon: Files, title: "العقود والمستندات", description: "احفظ المستند مع القضية واعرضه أو نزّله من الأرشيف.", steps: ["ارفع المستند واربطه بالقضية، أو افتح مسودة من المحرر.", "اعرض المستند من الأرشيف أو نزّله بالاسم المحفوظ."] },
  { Icon: Wallet, title: "المالية والأتعاب", description: "تابع الأتعاب والدفعات والسجلات المالية للمكتب.", steps: ["افتح المالية وراجع السجلات المسجلة.", "اربط البند بالملف المناسب وتابع الدفعات حسب صلاحيتك."] },
  { Icon: BookOpen, title: "المكتبة وأحكام النقض", description: "ارجع إلى المصادر القانونية المتاحة أثناء تجهيز الملف.", steps: ["ابحث في المصادر المتاحة بعنوان الحكم أو موضوعه.", "افتح المصدر وراجعه قبل الاستشهاد به."] },
  { Icon: BookOpenCheck, title: RAJIH_BRAND_AR, description: "مساعد للبحث القانوني ومراجعة المصادر ضمن عمل المحامي.", steps: ["افتح راجح واطرح سؤالك القانوني.", "راجع الإجابة ومصادرها قبل استخدامها في ملف أو مذكرة."] },
  { Icon: UserRoundCog, title: "فريق العمل والمتدربون", description: "تابع أعضاء المكتب والأدوار المرتبطة بعمل الفريق.", steps: ["افتح صفحة الفريق وراجع الأعضاء والأدوار.", "تابع توزيع العمل من المهام المرتبطة بالقضايا."] },
  { Icon: ChartNoAxesCombined, title: "التقارير والإحصائيات", description: "راجع مؤشرات العمل والتقارير من داخل مساحة المكتب.", steps: ["افتح التقارير واختر العرض المناسب.", "راجع المؤشرات على ضوء السجلات المسجلة داخل المكتب."] },
  { Icon: ShieldCheck, title: "إدارة المكتب", description: "راجع بيانات المكتب والأدوار الممنوحة لأعضائه.", steps: ["افتح إدارة المكتب وراجع بيانات المؤسسة.", "راجع عضويتك والدور الممنوح لحسابك."] },
];

function ArchiveScene() {
  const scene = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const element = scene.current;
    if (!element || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting && entry.intersectionRatio >= 0.25);
    }, { threshold: 0.25 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={scene} className={sceneStyles.archiveScene} data-revealed={visible} data-playing={visible && !paused}>
      <div className={sceneStyles.sceneCamera} aria-hidden="true">
        <div className={sceneStyles.bookcase}>
          {[0, 1, 2, 3].map((shelf) => (
            <div key={shelf} className={sceneStyles.bookshelf}><i /><i /><i /><i /><i /></div>
          ))}
        </div>
        <div className={sceneStyles.deskModel}>
          <div className={sceneStyles.deskShadow} />
          <div className={sceneStyles.deskLeg}><i /></div>
          <div className={sceneStyles.deskLeg}><i /></div>
          <div className={sceneStyles.deskSurface}>
            <i className={sceneStyles.deskEdge} />
            <i className={sceneStyles.deskSide} />
            <div className={sceneStyles.deskPad} />
            <div className={sceneStyles.caseFolder}>
              <i className={sceneStyles.folderCover} data-moving-part="cover" />
              <i className={sceneStyles.folderSheet} data-moving-part="sheet" />
            </div>
            <div className={sceneStyles.folderStack}><i /><i /><i /></div>
            <div className={sceneStyles.scaleBase}>
              <div className={sceneStyles.scaleUpright}>
                <i className={sceneStyles.scaleColumn} />
                <div className={sceneStyles.scaleBeam} data-moving-part="beam">
                  <div className={sceneStyles.scaleHanger} data-moving-part="pan"><i /></div>
                  <div className={sceneStyles.scaleHanger} data-moving-part="pan"><i /></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <button className={sceneStyles.sceneToggle} type="button" onClick={() => setPaused(!paused)}>
        {paused ? "تشغيل الحركة" : "إيقاف الحركة"}
      </button>
    </div>
  );
}

function LoginSubmitButton({ready}:{ready:boolean}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending||!ready} className={styles.submit}>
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
  const captcha=useAuthCaptcha("login");
  const active=useRef(false);
  async function submit(formData:FormData){
    if(active.current||!captcha.take(formData))return;
    active.current=true;
    try{await login(formData);}finally{active.current=false;}
  }
  const error = searchParams.get("error");
  const errorMessage = error === "missing_credentials"
    ? "أدخل البريد الإلكتروني المهني وكلمة المرور."
    : error === "captcha_required"
      ? "أكمل التحقق الأمني ثم حاول مرة أخرى."
      : error === "invalid_credentials"
      ? "تعذر تسجيل الدخول. راجع البريد الإلكتروني وكلمة المرور."
      : null;

  return (
    <section id="sign-in" className={styles.signIn} aria-labelledby="sign-in-title">
      <h1 id="sign-in-title">تسجيل الدخول</h1>
      <p className={styles.intro}>ادخل إلى مساحة عمل مكتبك.</p>

      <form action={submit} className={styles.form}>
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
        {captcha.field}
        <LoginSubmitButton ready={captcha.ready} />
      </form>

      <p className={styles.help}><Link href="/demo">جرّب مكتب AXIA التجريبي بدون حساب</Link></p>
      <p className={styles.help}><Link href="/auth/recovery" prefetch={false}>نسيت كلمة المرور؟</Link></p>
      <p className={styles.help}><Link href="/support">تحتاج مساعدة في الدخول؟</Link></p>
    </section>
  );
}

export default function LoginPage() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <div className={`${styles.portal} ${headingFont.variable}`}>
      <header className={styles.header}>
        <EntryIdentity />
        <nav aria-label="استكشف AXIA" className={styles.productNav}>
          <a href="#product-tour">جولة في النظام</a>
          <a href="#capabilities">الإمكانات</a>
          <a href="#workspace-access">الخصوصية والصلاحيات</a>
        </nav>
        <div className={styles.headerActions}>
          <PwaInstallButton className={styles.headerInstall} />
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

          <section id="product-tour" className={styles.tour} aria-labelledby="tour-title">
            <div className={styles.tourHeading}>
              <h2 id="tour-title">شاهد AXIA Legal أثناء العمل</h2>
              <p>جولة من داخل النظام، من متابعة القضايا والجلسات لحد الوصول للمستند المطلوب.</p>
            </div>
            <video className={styles.video} controls playsInline preload="none" poster="/product/axia-tour-v3.webp?v=axia-floating-mark" aria-label="جولة من شاشات AXIA Legal">
              <source src="/product/axia-tour-v3.mp4?v=axia-floating-mark" type="video/mp4" />
              <source src="/product/axia-tour-v3.webm?v=axia-floating-mark" type="video/webm" />
            </video>
            <div className={styles.tourMeta}>
              <a href="/product/axia-tour-v3.mp4?v=axia-floating-mark" target="_blank" rel="noopener">افتح الجولة في نافذة جديدة</a>
              <details id="tour-transcript" className={styles.transcript}>
                <summary>محتوى الجولة مكتوبًا</summary>
                <ol>
                  <li>من «نظرة عامة»، راجع مؤشرات المكتب وسجل القضايا وجلسات اليوم.</li>
                  <li>افتح سجل القضايا ثم التقويم لمراجعة الجلسات المرتبطة بملفاتك.</li>
                  <li>من «العقود والمستندات»، راجع الأرشيف والملفات المرتبطة بالقضية.</li>
                </ol>
              </details>
            </div>
          </section>
        </div>

        <section id="capabilities" className={styles.catalog} aria-labelledby="capabilities-title">
          <h2 id="capabilities-title">استكشف أقسام النظام</h2>
          <ul className={styles.features}>
            {features.map(({ Icon, title, description, steps }) => (
              <li key={title}>
                <details name="axia-capabilities" className={styles.feature}>
                  <summary>
                    <Icon className={styles.featureIcon} size={23} strokeWidth={1.6} aria-hidden="true" />
                    <span className={styles.featureLabel}>
                      <strong>{title}</strong>
                      <span>{description}</span>
                    </span>
                    <ChevronDown className={styles.chevron} size={19} aria-hidden="true" />
                  </summary>
                  <ol className={styles.steps}>{steps.map((step) => <li key={step}>{step}</li>)}</ol>
                </details>
              </li>
            ))}
          </ul>
        </section>

        <ArchiveScene />

        <section className={styles.pitch} aria-labelledby="pitch-title">
          <div>
            <h2 id="pitch-title">خلّي ملف القضية نقطة البداية.</h2>
            <p>لما يطلب الموكل تحديث، أو يحين موعد جلسة، فريقك يقدر يرجع للقضية ومستنداتها والمهام المرتبطة بها من نفس مساحة العمل. AXIA Legal بيجمع شغل المكتب اليومي في مكان واحد، من متابعة الملفات لحد مراجعة الأتعاب.</p>
          </div>
          <Link href="/contact" className={styles.pitchLink}>اطلب عرضًا لمكتبك <ArrowUpLeft size={17} aria-hidden="true" /></Link>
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
        </nav>
      </footer>
    </div>
  );
}
