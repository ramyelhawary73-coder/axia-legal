"""Recreate the three synthetic demo PDFs (requires Python + PyMuPDF)."""
import fitz
from pathlib import Path

root = Path(__file__).resolve().parents[1]
base = root / "public/demo-assets"
base.mkdir(exist_ok=True)
font = root / "src/app/login/fonts/NotoKufiArabic-Bold.ttf"
archive = fitz.Archive(str(font.parent))
items = [
    ("service-contract.pdf", "عقد خدمات: نموذج تدريب", "الطرف الأول: شركة المثال للخدمات (خيالية)", "الطرف الثاني: شركة النموذج للتوريدات (خيالية)", "قيمة الخدمات الافتراضية: 85,000 جنيه. الملف للتدريب على إدارة العقود ولا ينشئ أي التزام أو حق."),
    ("case-note.pdf", "مذكرة متابعة: نموذج تدريب", "مرجع الملف: DEMO-2026-001", "جلسة المراجعة الافتراضية: 30 ديسمبر 2026", "المطلوب: استكمال حافظة المستندات ومراجعة الوقائع. هذه مذكرة تشغيل تدريبية وليست رأيًا أو صحيفة دعوى."),
    ("fee-receipt.pdf", "إيصال أتعاب: نموذج تدريب", "مرجع الملف: DEMO-2026-001", "المبلغ الافتراضي: 5,000 جنيه", "أتعاب متفق عليها (افتراضية): 15,000 جنيه. لا يثبت هذا النموذج دفع أموال ولا يصلح للإيداع أو المحاسبة."),
]
for name, title, line1, line2, line3 in items:
    doc = fitz.open()
    page = doc.new_page(width=595, height=842)
    css = '@font-face{font-family:Kufi;src:url(NotoKufiArabic-Bold.ttf)} body{font-family:Kufi;font-size:13px;color:#172033;line-height:1.7} h1{font-size:22px;color:#9b7015} .notice{border:2px solid #b58a21;background:#fff5d8;padding:12px;margin:18px 0;font-size:14px}'
    html = f'<div dir="rtl"><p style="color:#9b7015">AXIA LEGAL / DEMO</p><h1>{title}</h1><p class="notice">بيانات اصطناعية: غير صالح للاستخدام الرسمي</p><p>{line1}</p><p>{line2}</p><p>{line3}</p><p>المستند جزء من نموذج عرض AXIA Legal المستقل. لا يتعلق بأي موكل أو قضية حقيقية.</p></div>'
    spare, scale = page.insert_htmlbox(fitz.Rect(45, 50, 550, 790), html, css=css, archive=archive)
    assert spare >= 0 and scale > 0.9
    doc.subset_fonts()
    temp = base / (name + ".tmp")
    doc.save(temp, garbage=4, deflate=True)
    doc.close()
    check = fitz.open(temp)
    assert len(check) == 1 and len(check[0].get_text()) > 100
    check.close()
    temp.replace(base / name)
