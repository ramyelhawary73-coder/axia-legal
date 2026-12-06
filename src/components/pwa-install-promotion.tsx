"use client";
import { useId, useRef, useState } from "react";
import Image from "next/image";
import { Download, X } from "lucide-react";
import { guides } from "@/lib/pwa-install-guides";
import { usePwa } from "@/components/pwa-provider";
export function PwaInstallButton({ className = "axia-install-shortcut", label = "تثبيت التطبيق", showIcon = true }: {
  className?: string;
  label?: string;
  showIcon?: boolean;
}) {
  const pwa = usePwa();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [platform, setPlatform] = useState<keyof typeof guides>("desktop");
  if (pwa.standalone || pwa.installed) return null;

  function openGuide() {
    const appleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setPlatform(appleMobile ? "ios" : /Android/i.test(navigator.userAgent) ? "android" : "desktop");
    dialog.current?.showModal();
  }

  return <>
    <button type="button" aria-label={label} className={className} onClick={() => {
      if (pwa.canInstall) void pwa.install().then(result => { if (!result) openGuide(); });
      else openGuide();
    }}>{showIcon && <Download size={18} aria-hidden="true" />}<span>{label}</span></button>
    <dialog ref={dialog} aria-labelledby={title} className="axia-install-dialog" onClick={event => {
      if (event.currentTarget === event.target) event.currentTarget.close();
    }}>
      <div className="p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <Image src="/pwa/icon-192.png?v=axia-mark-2" alt="" width={44} height={44} unoptimized className="rounded-xl" />
          <h2 id={title} className="flex-1 text-lg font-bold">تثبيت AXIA Legal</h2>
          <button type="button" className="axia-icon-action" aria-label="إغلاق إرشادات التثبيت" onClick={() => dialog.current?.close()}><X size={19} aria-hidden="true" /></button>
        </div>
        <ol className="mt-5 list-decimal space-y-2 ps-5 text-sm leading-7 text-[var(--text-muted)]">
          {guides[platform].steps.map(step => <li key={step}>{step}</li>)}
        </ol>
      </div>
    </dialog>
  </>;
}
export function PwaInstallPromotion() {
  const pwa=usePwa(),[dismissed,setDismissed]=useState(false);
  if(pwa.standalone||pwa.installed||dismissed)return null;
  return <section aria-label="AXIA على جهازك" className="axia-install-promotion">
    <Image src="/pwa/icon-192.png?v=axia-mark-2" alt="" width={48} height={48} unoptimized className="rounded-[14px] shrink-0"/>
    <div className="min-w-0 flex-1"><p className="font-bold text-base">AXIA على جهازك {pwa.preview?<span className="axia-preview-label">نسخة مراجعة</span>:null}</p><p className="mt-1 text-sm leading-6 text-[var(--text-muted)]">أيقونة واحدة. نافذة مستقلة. وصول أسرع لمكتبك.</p></div>
    <PwaInstallButton className="axia-primary-action" label="تثبيت AXIA" />
    <button type="button" aria-label="إخفاء اقتراح التثبيت لهذه الزيارة" className="axia-icon-action" onClick={()=>setDismissed(true)}><X size={18} aria-hidden="true"/></button>
    {pwa.message?<p role="status" className="basis-full text-sm leading-6">{pwa.message}</p>:null}
  </section>;
}
