export default function Loading() {
  return (
    <div className="min-h-full bg-[var(--bg)] text-[var(--text)]">
      <div role="status"
        className="flex min-h-14 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--panel)] px-4 pt-[env(safe-area-inset-top)]">
        <span className="text-base font-semibold tracking-tight" dir="ltr">AXIA Legal</span>
        <span className="text-sm text-[var(--text-muted)]">جارٍ التحميل…</span>
      </div>
    </div>
  );
}
