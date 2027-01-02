"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, BookOpen, Check, ChevronLeft, Search, X } from "lucide-react";
import type { NavigationTab } from "@/types/legal";
import styles from "./office-guide.module.css";

type Chapter = {
  tab: NavigationTab;
  title: string;
  area: string;
  steps: string[];
  verify: string;
  tryIt: string;
};
const chapters: Chapter[] = [
  {
    tab: "overview", title: "ابدأ يومك", area: "نظرة عامة",
    steps: ["تحقق من اسم المكتب وحسابك قبل فتح الملفات. من الهاتف افتح قائمة الأقسام أعلى الشاشة.", "راجع جلسات اليوم والمهام المفتوحة، ثم افتح الملف الأقرب موعدًا.", "استخدم البحث باسم الموكل أو رقم القضية. طابق السنة والمحكمة قبل اختيار النتيجة."],
    verify: "لو لم يظهر ملف تعرفه، راجع التصفية وصلاحية الوصول مع مسؤول المكتب قبل إنشاء ملف آخر.",
    tryIt: "ابدأ بالقضية الوحيدة في مكتب العرض. قارن عدد المهام المفتوحة قبل إتمام مهمة وبعدها.",
  },
  {
    tab: "clients", title: "سجّل الموكل والتوكيل", area: "الموكلين والتوكيلات",
    steps: ["ابحث عن الموكل أولًا بالاسم وأحد بيانات الاتصال لتفادي تكرار البطاقة.", "اختر «إضافة موكل جديد» وأدخل بيانات صاحب الصفة ثم احفظ وافتح بطاقته.", "راجع رقم التوكيل وسنته ومكتب التوثيق وحدود التفويض قبل ربطه بالعمل المطلوب."],
    verify: "قارن الصفة وسريان التفويض بأصل التوكيل. لا ترفع مستندات شخصية في حساب مشترك.",
    tryIt: "افتح بطاقة شركة المثال للخدمات وابحث عن مرجع التوكيل التدريبي.",
  },
  {
    tab: "matters", title: "افتح ملف قضية", area: "القضايا والملفات",
    steps: ["اختر «قيد قضية جديدة» وحدد الموكل المسجل وصفته في الدعوى.", "أدخل رقم الدعوى والسنة والمحكمة والدائرة والخصوم والمرحلة من الأوراق.", "احفظ وافتح الملف من القائمة. راجع بيانات القيد وحدد الإجراء التالي والمسؤول عنه."],
    verify: "تأكد أن الموكل الصحيح يظهر داخل القضية قبل إضافة أي جلسة أو مستند أو قيد مالي.",
    tryIt: "افتح مطالبة عقد الخدمات، وحدد المحكمة وقيمة المطالبة والإجراء التالي.",
  },
  {
    tab: "hearings", title: "تابع الجلسة وقرارها", area: "الجلسات والتقويم",
    steps: ["افتح ملف القضية المعنية وراجع آخر جلسة مسجلة قبل تحديد الموعد التالي.", "أدخل تاريخ الجلسة ووقتها والمحكمة واربطها بالقضية، ثم راجع ظهورها في التقويم.", "بعد الحضور أثبت القرار والموعد الجديد حسب محضر الجلسة وسجّل مهمة لتنفيذ المطلوب قبل الموعد."],
    verify: "راجع الميعاد من مستنده الأصلي حتى لو وصل تذكير. لا تعتمد على الإشعارات وحدها لحساب مواعيد الطعن.",
    tryIt: "قارن قرار التأجيل بالجلسة القادمة وحدد المستندات المطلوبة.",
  },
  {
    tab: "tasks", title: "أسند مهمة وتابعها", area: "قلم المحضرين والمهام",
    steps: ["اختر «تكليف بمهمة إجرائية جديدة» أو استخدم Ctrl+N على الكمبيوتر.", "اكتب إجراءً محددًا، واربطه بالقضية، وحدد المسؤول وموعدًا يسبق الجلسة.", "راجع المهمة في القائمة وتابع حالتها. بعد التنفيذ أثبت النتيجة في الملف ثم علّم المهمة مكتملة."],
    verify: "إذا لم يظهر اسم المسؤول فتحقق من عضويته وإتاحة القضية له.",
    tryIt: "غيّر حالة «إعداد حافظة المستندات» ثم ارجع للنظرة العامة وشاهد العدد الجديد.",
  },
  {
    tab: "documents", title: "اختر صيغة واحفظ المستند", area: "العقود والمستندات",
    steps: ["افتح «القوالب» ثم «مكتبة العقود والصيغ». ابحث باسم الموضوع أو المعرف، أو اختر «الدفعة الأخيرة».", "اضغط Word لحفظ نسخة عمل واملأ الحقول المظللة. راجع الوقائع والأسانيد والطلبات والصفة والتواريخ قبل الاعتماد.", "للكتابة داخل المكتب افتح «المسودات». عند اكتمال المراجعة ارفع الملف النهائي إلى الأرشيف واربطه بالقضية."],
    verify: "التنزيل وحده لا يضيف المستند إلى الملف. افتح الأرشيف وتحقق من اسم النسخة والقضية وصلاحيات العرض.",
    tryIt: "نزّل عقد الخدمات التدريبي بصيغة PDF. تقتصر جولة الزائر على مستندات خيالية، وتتاح صيغ Word للمصرح لهم داخل المكتب.",
  },
  {
    tab: "finance", title: "افصل الدفعات عن المصروفات", area: "المالية والأتعاب",
    steps: ["راجع الأتعاب المتفق عليها للقضية قبل تسجيل حركة جديدة.", "اختر دفعة أتعاب أو مصروفًا، وأدخل المبلغ وتاريخه ومرجع الإيصال مرة واحدة.", "إذا ظهر «طلب قيد» فانتظر مراجعة المسؤول، ثم طابق الحركة المعتمدة مع الإيصال ورصيد القضية."],
    verify: "المصروف لا يسدد الأتعاب. لا تكرر القيد عند تأخر التحديث قبل مراجعة السجل.",
    tryIt: "سجّل مصروفًا تجريبيًا قدره ١٢٠ جنيهًا. يصبح مجموع المصروفات ٤٧٠ جنيهًا ويبقى رصيد الأتعاب ١٠ آلاف جنيه عند البدء من الحالة الأصلية.",
  },
  {
    tab: "library", title: "تحقق من المرجع القانوني", area: "المكتبة وأحكام النقض",
    steps: ["ابحث بموضوع المسألة أو رقم الطعن أو التشريع في المصادر المتاحة.", "افتح المصدر وراجع الجهة والتاريخ والنص الكامل وتعديلاته وسريانه على الواقعة.", "انقل المرجع الدقيق إلى مسودة العمل واحتفظ بما يتيح الرجوع إلى الأصل."],
    verify: "للبحث عن صيغة Word افتح العقود والمستندات ثم القوالب. خصص هذا القسم للمراجع والأحكام.",
    tryIt: "تعرف على الفرق بين البحث القانوني وبين مستندات القضية التدريبية.",
  },
  {
    tab: "rajih", title: "راجع عملك مع راجح", area: "راجح",
    steps: ["حدد المسألة القانونية والسؤال المطلوب دون إدخال أسرار أو بيانات لا تلزم السؤال.", "اطلب قائمة بالنقاط المطلوب التحقق منها والمستندات الناقصة. راجع ما استند إليه الرد.", "طابق كل إحالة بالمصدر الرسمي، وراجع أي إجراء مقترح بنفسك قبل إقراره."],
    verify: "لا تعتمد رقم حكم أو ميعادًا إجرائيًا بلا سند موثوق. تتوقف الإتاحة على صلاحيات مكتبك.",
    tryIt: "اقرأ المثال التدريبي واقترح بنفسك المستند الذي يثبت تنفيذ الخدمة.",
  },
  {
    tab: "team", title: "وزّع صلاحيات الفريق", area: "فريق العمل والمتدربون",
    steps: ["من حساب المسؤول راجع الأعضاء الحاليين قبل توجيه دعوة عند إتاحة الدعوات.", "تحقق من البريد والدور المطلوب. خصص لكل مستخدم حسابه وامنحه أقل وصول يحتاجه.", "اربط الأعمال بالأشخاص المعنيين وراجع الصلاحيات عند تغيير المسؤول أو انتهاء التدريب."],
    verify: "لا تشارك حساب مالك المكتب أو المطور مع الزوار. أرسل رابط الجولة التدريبية.",
    tryIt: "قارن مسؤوليات مدير المكتب ومحامي العرض ومسؤول المتابعة.",
  },
  {
    tab: "reports", title: "اقرأ تقرير المكتب", area: "التقارير والإحصائيات",
    steps: ["حدد الفترة ومجال التقرير عند توافر المرشحات.", "قارن أعداد القضايا والجلسات والمهام بسجلاتها مع مراعاة صلاحياتك.", "راجع الدفعات المعتمدة والمصروفات منفصلة. عالج الخطأ في سجله الأصلي قبل اعتماد التقرير."],
    verify: "راجع نطاق التقرير قبل مشاركته، واحجب بيانات غير المعنيين.",
    tryIt: "راجع تقرير القضية الواحدة بعد تغيير حالة مهمة أو تسجيل مصروف.",
  },
  {
    tab: "administration", title: "أمّن الحساب والهاتف", area: "إدارة المكتب والترخيص",
    steps: ["راجع بيانات المكتب وحالة التفعيل. فعّل التحقق الإضافي لحسابك عندما يتاح واحفظ وسائل الاسترداد بمكان آمن.", "للتثبيت افتح دليل التثبيت من متصفح الهاتف. فعّل التذكيرات على جهازك الخاص فقط وتحقق من الاتصال قبل الحفظ.", "إذا فقدت جهازك أبلغ المسؤول فورًا لإيقاف الوصول وإبطال الجلسات المتأثرة. غيّر كلمة المرور من جهاز موثوق ولا تسلم رمز البريد لأحد."],
    verify: "عند غياب زر أو تعذر الدخول راجع الاتصال والدور والتفعيل. أرسل للدعم وصف الخطأ ووقته دون أوراق القضية أو الأسرار.",
    tryIt: "جرّب إعادة ضبط بيانات العرض للرجوع إلى الحالة الأولى دون التأثير على أي مكتب.",
  },
];

const normalize = (s: string) => s.trim().toLowerCase().replace(/[ً-ْ]/g, "").replace(/[إأآ]/g, "ا").replace(/ة/g, "ه");
const number = (i: number) => i.toLocaleString("ar-EG");

export function OfficeGuide({ demo, onNavigate }: {
  demo?: boolean; onNavigate: (tab: NavigationTab) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const [selected, setSelected] = useState(0);
  const [query, setQuery] = useState("");
  const [done, setDone] = useState<number[]>([]);
  const chapter = chapters[selected];
  const results = chapters.map((c,i)=>({c,i})).filter(({c}) =>
    normalize([c.title,c.area,...c.steps,c.verify,c.tryIt].join(" ")).includes(normalize(query)));
  useEffect(() => {
    if (!demo) return;
    const show = () => { if (location.hash === "#guide" && !dialog.current?.open) dialog.current?.showModal(); };
    show();
    window.addEventListener("hashchange", show);
    return () => window.removeEventListener("hashchange", show);
  }, [demo]);
  function choose(i: number) {
    setSelected(i);
    setQuery("");
    dialog.current?.scrollTo(0,0);
  }
  return <>
    <button type="button" title="دليل التشغيل" aria-label="دليل التشغيل" aria-haspopup="dialog"
      className={demo ? styles.trigger : "axia-glass axia-guide-trigger"} onClick={()=>dialog.current?.showModal()}>
      <BookOpen size={19} aria-hidden />
      <span className="axia-guide-full">دليل التشغيل</span>
      {!demo && <span className="axia-guide-short">الدليل</span>}
    </button>
    <dialog ref={dialog} dir="rtl" aria-labelledby={heading} className={styles.dialog}
      onClose={()=>{ if(demo && location.hash==="#guide") history.replaceState(null,"",location.pathname+location.search); }}>
      <div className={styles.top}>
        <strong id={heading}><BookOpen size={21} aria-hidden/> دليل تشغيل AXIA</strong>
        <button type="button" aria-label="إغلاق الدليل" onClick={()=>dialog.current?.close()}><X size={21}/></button>
      </div>
      <div className={styles.layout}>
        <aside>
          <label><Search size={18}/><input aria-label="ابحث في دليل التشغيل" type="search" placeholder="ابحث عن خطوة أو مشكلة" value={query} onChange={e=>setQuery(e.target.value)}/></label>
          <div className={styles.list}>
            {results.map(({c,i})=><button key={c.tab} type="button" aria-current={selected===i?"step":undefined} onClick={()=>choose(i)}>
              <span>{done.includes(i)?<Check aria-label="تم" size={17}/>:number(i+1)}</span>{c.title}</button>)}
            {!results.length&&<button type="button" onClick={()=>setQuery("")}>لا توجد نتائج · عرض الكل</button>}
          </div>
        </aside>
        <article>
          <div className={styles.meter}><b>{demo?"جولة القضية الواحدة":"مساحة المكتب"}</b><span>تمت مراجعة {number(done.length)} من {number(chapters.length)}</span></div>
          <progress aria-label="تقدم قراءة الدليل" max={chapters.length} value={done.length}/>
          <small>الخطوة {number(selected+1)} · {chapter.area}</small>
          <h2 aria-live="polite">{chapter.title}</h2>
          {demo && <div className={styles.try}><b>جرّب في مكتب العرض</b><p>{chapter.tryIt}</p></div>}
          <h3>{demo?"طريقة العمل في المكتب الفعلي":"خطوات التنفيذ"}</h3>
          <ol>{chapter.steps.map(step=><li key={step}>{step}</li>)}</ol>
          <div className={styles.review}><b>قبل المتابعة</b><p>{chapter.verify}</p></div>
          <div className={styles.actions}>
            <button type="button" onClick={()=>{ dialog.current?.close(); onNavigate(chapter.tab); }}>افتح {chapter.area} <ArrowLeft size={17}/></button>
            <button type="button" onClick={()=>{
              setDone(current=>current.includes(selected)?current:[...current,selected]);
              choose((selected+1)%chapters.length);
            }}>{selected===chapters.length-1?"إنهاء والعودة للبداية":"تمت المراجعة · التالي"} <ChevronLeft size={17}/></button>
          </div>
          <footer>التقدم مؤقت لهذه الجولة. تظهر الوظائف حسب دورك وتفعيل المكتب. <a href="/install" target="_blank" rel="noreferrer">دليل التثبيت</a></footer>
        </article>
      </div>
    </dialog>
  </>;
}
