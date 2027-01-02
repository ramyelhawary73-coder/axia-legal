"use client";

import { useEffect, useState } from "react";
import { ContractRegister, type ReviewCopies } from "./contract-register";

export default function PlatformLibrary() {
  const [copies, setCopies] = useState<ReviewCopies>();
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/office-forms?scope=platform", {
      cache: "no-store", redirect: "error", signal: controller.signal,
    }).then(async response => {
      if (!response.ok) throw Error("unavailable");
      const index = await response.json();
      if (!controller.signal.aborted) setCopies(index);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);
  if (failed) return <div role="alert">
    تعذّر فتح المكتبة. راجع اتصالك وصلاحية جلسة المطور والتحقق بخطوتين.
    <button type="button" className="min-h-11 px-4 underline"
      onClick={() => { setFailed(false); retry(n => n + 1); }}>إعادة المحاولة</button>
  </div>;
  if (!copies) return <p role="status">جارٍ فتح مكتبة الصيغ…</p>;
  return <section className="min-w-0">
    <p className="mb-3 text-sm">صيغ Word فارغة للمراجعة. لا تشمل ملفات القضايا أو بيانات الموكلين.</p>
    <ContractRegister copies={copies} officeFiles="platform" />
  </section>;
}
