"use client";

import { FolderDown, Check } from "lucide-react";
import { SnapshotFormat } from "@/types/snapshot";
import type { DailySnapshotManagerModel } from "./use-model";

export function SnapshotConfiguration({ model }: { model: Pick<DailySnapshotManagerModel, "autoExportScope" | "config" | "handleSaveConfig" | "isDataReady" | "setConfig"> }) {
  const { autoExportScope, config, handleSaveConfig, isDataReady, setConfig } = model;
  return (
    <div className="space-y-6 max-w-2xl">
      <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
          <div>
            <h3 className="font-bold text-sm text-[var(--text)]">
              التصدير التلقائي اليومي (Daily Auto-Export)
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              تصدير لقطة محدثة يومياً بجميع القضايا المفتوحة والمهام القضائية إلى مسار الحفظ المختار
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              aria-label="تفعيل التصدير التلقائي للّقطة اليومية"
              checked={config.enabled}
              onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-[var(--accent)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--axia-gold)]"></div>
          </label>
        </div>
    
        {/* Destination Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-[var(--text)]">
            وجهة التصدير والحفظ (Export & Sync Destination)
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setConfig({ ...config, destination: "download_folder" })}
              className={`p-3 rounded-xl border text-right transition flex flex-col justify-between ${
                config.destination === "download_folder"
                  ? "border-[var(--axia-gold)] bg-[var(--axia-gold-dim)]/20 text-[var(--text)]"
                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:border-[var(--axia-gold)]/40"
              }`}
            >
              <FolderDown className={`size-5 mb-2 ${config.destination === "download_folder" ? "text-[var(--axia-gold)]" : ""}`} />
              <div>
                <div className="font-bold text-xs text-[var(--text)]">مجلد التنزيل المحلي</div>
                <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
                  تنزيل مباشر لملف التقرير في مجلد Downloads بجهازك
                </div>
              </div>
            </button>
    
            <div className="rounded-xl border border-[var(--border)] p-3 text-xs text-[var(--text-muted)] sm:col-span-2">
              المزامنة السحابية غير مفعّلة. التنزيل المحلي هو الوجهة المتاحة؛ لا تُحفظ ملفات هذه اللقطات على الخادم.
            </div>
          </div>
        </div>
    
        {/* Format Selection */}
        <div className="grid gap-4 sm:grid-cols-2 pt-2">
          <div>
            <label className="block text-[var(--text-muted)] mb-1 font-semibold">
              صيغة ملف اللقطة الافتراضية
            </label>
            <select
              value={config.format}
              onChange={(e) => setConfig({ ...config, format: e.target.value as SnapshotFormat })}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
            >
              <option value="json">JSON - بيانات اللقطة الجزئية</option>
              <option value="markdown">Markdown / Text - تقرير نصي تنفيذي منسق</option>
              <option value="csv">CSV / Excel - جداول بيانات متوافقة مع إكسيل</option>
            </select>
          </div>
    
          <div>
            <label className="block text-[var(--text-muted)] mb-1 font-semibold">
              الجدولة في الخلفية غير مفعّلة
            </label>
            <input
              type="time"
              disabled
              title="الجدولة في الخلفية غير متاحة؛ يعمل التصدير عند فتح الصفحة فقط."
              value={config.autoExportTime}
              onChange={(e) => setConfig({ ...config, autoExportTime: e.target.value })}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
            />
          </div>
        </div>
    
        <p className="text-sm text-[var(--text-muted)]">
          التنزيل التلقائي متوقف افتراضيًا. فعّل الخيارين واحفظهما إذا رغبت في تنزيل يومي عند فتح الصفحة لاحقًا.
          الملف المحلي غير مشفّر ويشمل بيانات القضايا النشطة والمهام المعلقة. يمكنك إيقاف الخيار في أي وقت.
        </p>
        {/* Explicit opt-in for this office and account */}
        <div className="pt-2">
          <label className="flex items-center gap-2 cursor-pointer text-[var(--text)]">
            <input
              type="checkbox"
              checked={config.autoDownloadOnAppOpen}
              disabled={!isDataReady || !autoExportScope}
              onChange={(e) => setConfig({ ...config,
                autoDownloadOnAppOpen: e.target.checked,
                autoDownloadConsent: e.target.checked && autoExportScope ? `v1:${autoExportScope}` : undefined,
              })}
              className="rounded border-[var(--border)] text-[var(--axia-gold)] focus:ring-[var(--axia-gold)]"
            />
            <span>أوافق على تنزيل اللقطة تلقائيًا عند فتح الصفحة لهذا الحساب والمكتب على هذا المتصفح</span>
          </label>
        </div>
      </div>
    
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={handleSaveConfig}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--text)] px-4 py-2 text-xs font-bold text-[var(--bg)] shadow-md hover:opacity-90 transition"
        >
          <Check className="size-4" />
          <span>حفظ إعدادات اللقطة</span>
        </button>
      </div>
    </div>
  );
}
