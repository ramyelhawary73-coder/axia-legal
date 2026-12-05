import Link from "next/link";
import { AxiaBrandLogo } from "@/components/axia-brand-logo";

export default function LaunchLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="border-b border-[var(--border)] bg-[var(--panel)]">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-4">
          <AxiaBrandLogo mode="lockup" size="sm" />
          <Link href="/login" className="inline-flex min-h-11 items-center text-sm font-semibold hover:underline">
            تسجيل الدخول
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-5 px-5 py-12 [&_a]:break-all [&_a]:underline [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:mb-2 [&_h2]:font-bold [&_p]:leading-8">
        {children}
      </main>
      <footer className="border-t border-[var(--border)]">
        <nav aria-label="روابط AXIA" className="mx-auto flex max-w-3xl flex-wrap gap-x-6 px-5 text-sm">
          <Link href="/support" className="inline-flex min-h-11 items-center hover:underline">الدعم الفني</Link>
          <Link href="/privacy" className="inline-flex min-h-11 items-center hover:underline">الخصوصية</Link>
          <Link href="/contact" className="inline-flex min-h-11 items-center hover:underline">تواصل معنا</Link>
        </nav>
      </footer>
    </div>
  );
}
