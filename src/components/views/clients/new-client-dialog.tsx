"use client";

import { Plus, X, ChevronDown } from "lucide-react";
import { Client } from "@/types/legal";
import type { ClientsViewModel } from "./use-model";

export function NewClientDialog({ model }: { model: Pick<ClientsViewModel, 
  "address" | "email" | "handleCreateClient" | "isSavingClient" | "name" | "nationalIdOrCr"
  | "phone" | "setAddress" | "setEmail" | "setIsNewClientOpen" | "setName"
  | "setNationalIdOrCr" | "setPhone" | "setType" | "type"
> }) {
  const {
    address, email, handleCreateClient, isSavingClient, name, nationalIdOrCr, phone,
    setAddress, setEmail, setIsNewClientOpen, setName, setNationalIdOrCr, setPhone, setType,
    type,
  } = model;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="relative h-[94vh] sm:h-auto sm:max-h-[90vh] w-full sm:max-w-xl overflow-y-auto rounded-t-[28px] sm:rounded-3xl border-t sm:border border-[var(--border)] bg-[var(--panel)] p-6 shadow-2xl animate-in zoom-in-95 duration-200 custom-scrollbar">
        <button
          onClick={() => setIsNewClientOpen(false)}
          className="absolute left-4 top-4 grid size-8 place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)] transition-colors"
        >
          <X className="size-4" />
        </button>
    
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--axia-gold)] uppercase tracking-wider mb-2">
          <Plus className="size-4" />
          <span>إدراج موكل جديد</span>
        </div>
        
        <h2 className="text-xl font-bold text-[var(--text)] border-b border-[var(--border)] pb-4">تسجيل بيانات موكل / شركة</h2>
        
        <form onSubmit={handleCreateClient} className="mt-4 space-y-4 text-xs">
          <div>
            <label className="block text-[var(--text-muted)] mb-1 font-medium">اسم الموكل أو المنشأة</label>
            <input
              type="text"
              required
              placeholder="مثال: شركة القاهرة للتطوير والاستثمار العقاري"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
            />
          </div>
    
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[var(--text-muted)] mb-1 font-medium">نوع الكيان</label>
              <div className="relative">
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as Client["type"])}
                  className="appearance-none w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
                >
                  <option value="شركة / مؤسسة">شركة / مؤسسة تجارية</option>
                  <option value="فرد / شخص طبيعي">فرد / شخص طبيعي</option>
                </select>
                <ChevronDown className="absolute left-2.5 top-2.5 size-3 text-[var(--text-muted)] pointer-events-none" />
              </div>
            </div>
    
            <div>
              <label className="block text-[var(--text-muted)] mb-1 font-medium">رقم السجل التجاري أو الرقم القومي</label>
              <input
                type="text"
                placeholder="مثال: س.ت ٥١٩٣٠٢ / ر.ق ٢٨٠٠..."
                value={nationalIdOrCr}
                onChange={(e) => setNationalIdOrCr(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
              />
            </div>
          </div>
    
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[var(--text-muted)] mb-1 font-medium">رقم الهاتف الأساسي</label>
              <input
                type="text"
                required
                placeholder="+20 100 000 0000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none text-left"
                dir="ltr"
              />
            </div>
    
            <div>
              <label className="block text-[var(--text-muted)] mb-1 font-medium">البريد الإلكتروني</label>
              <input
                type="email"
                placeholder="client@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none text-left"
                dir="ltr"
              />
            </div>
          </div>
    
          <div className="rounded-xl border border-[var(--border)] bg-[var(--accent)]/40 p-3 text-[11px] leading-relaxed text-[var(--text-muted)]">
            بيانات التوكيلات لها سجل مستقل ولم يتم ربط واجهته بعد. سيتم حفظ الموكل الآن بدون اختلاق رقم توكيل أو مكتب توثيق، وستظهر القيم كـ«غير مسجل».
          </div>
    
          <div>
            <label className="block text-[var(--text-muted)] mb-1 font-medium">العنوان القانوني المختار للمراسلات</label>
            <input
              type="text"
              placeholder="مثال: ١٤ شارع قصر النيل، القاهرة"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
            />
          </div>
    
          <div className="pt-4 border-t border-[var(--border)] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsNewClientOpen(false)}
              className="rounded-md border border-[var(--border)] bg-[var(--panel)] px-4 py-2 text-xs font-semibold text-[var(--text)] hover:bg-[var(--accent)] transition-colors"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSavingClient}
              className="rounded-md bg-[var(--text)] px-4 py-2 text-xs font-bold text-[var(--bg)] shadow-md hover:opacity-90 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSavingClient ? "جارٍ الحفظ..." : "حفظ وتسجيل الموكل"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
