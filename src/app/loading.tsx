import Image from "next/image";

export default function Loading() {
  return (
    <div className="min-h-full bg-[var(--bg)] text-[var(--text)]">
      <div role="status"
        className="flex min-h-14 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--panel)] px-4 pt-[env(safe-area-inset-top)]">
        <div className="flex min-w-0 items-center gap-2.5">
          <Image src="/pwa/apple-touch-icon.png" alt="" width={32} height={32}
            loading="eager" className="shrink-0 rounded-lg" />
          <span className="text-base font-semibold tracking-tight" dir="ltr">AXIA Legal</span>
        </div>
        <span className="text-sm text-[var(--text-muted)]">جارٍ التحميل…</span>
      </div>
    </div>
  );
}
