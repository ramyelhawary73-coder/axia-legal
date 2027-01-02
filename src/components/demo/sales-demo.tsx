"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { Scale, Briefcase, CalendarDays, Users, CheckSquare, FileText, Wallet, BookOpen, Sparkles, BarChart3, Settings, Smartphone, Moon, Sun, RotateCcw, ArrowUpLeft } from "lucide-react";
import { AxiaBrandLogo } from "@/components/axia-brand-logo";
import { demoOffice, demoFinanceTotals, parseDemoAmount, type DemoFinanceKind, type DemoFinanceRecord } from "@/lib/demo/sample-office";
import { OfficeGuide } from "../office-guide";
import styles from "./sales-demo.module.css";

const nav = [
  { id: "overview", label: "نظرة عامة", Icon: Scale },
  { id: "matter", label: "القضايا والملفات", Icon: Briefcase },
  { id: "hearings", label: "الجلسات والتقويم", Icon: CalendarDays },
  { id: "client", label: "الموكلون والتوكيلات", Icon: Users },
  { id: "tasks", label: "قلم المحضرين والمهام", Icon: CheckSquare },
  { id: "documents", label: "العقود والمستندات", Icon: FileText },
  { id: "finance", label: "المالية والأتعاب", Icon: Wallet },
  { id: "library", label: "المكتبة وأحكام النقض", Icon: BookOpen },
  { id: "rajih", label: "راجح | الذكاء القانوني", Icon: Sparkles },
  { id: "team", label: "فريق العمل والمتدربون", Icon: Users },
  { id: "reports", label: "التقارير والإحصائيات", Icon: BarChart3 },
  { id: "admin", label: "إدارة المكتب", Icon: Settings },
  { id: "mobile", label: "المحامي على الموبايل", Icon: Smartphone },
] as const;
type Section = typeof nav[number]["id"];
type DemoTask = { id: string; title: string; assignee: string; due: string; done: boolean };
const money = (n: number) => new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 2 }).format(n) + " ج.م";
const createTasks = (): DemoTask[] => demoOffice.tasks.map(task => ({ ...task }));
const createFinance = (): DemoFinanceRecord[] => demoOffice.initialFinance.map(row => ({ ...row }));

function Card({ title, children }: { title: string; children: ReactNode }) {
  return <article className={styles.card}><h3>{title}</h3>{children}</article>;
}
function Metric({ label, value }: { label: string; value: ReactNode }) {
  return <div className={styles.metric}><span>{label}</span><strong>{value}</strong></div>;
}
function Info({ items }: { items: readonly (readonly [string, ReactNode])[] }) {
  return <dl className={styles.info}>{items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

export default function SalesDemo() {
  const [section, setSection] = useState<Section>("overview");
  const [tasks, setTasks] = useState(createTasks);
  const [finance, setFinance] = useState(createFinance);
  const [kind, setKind] = useState<DemoFinanceKind>("expense");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [notification, setNotification] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const totals = demoFinanceTotals(finance);
  const pending = tasks.filter(task => !task.done).length;
  const active = nav.find(item => item.id === section)!;
  function navigate(next: Section) {
    setSection(next);
    document.getElementById("demo-content")?.scrollTo(0, 0);
    setMessage("");
  }
  function reset() {
    setTasks(createTasks()); setFinance(createFinance()); setAmount(""); setKind("expense");
    setNotification(false); setMessage("أُعيدت بيانات العرض الافتراضية.");
  }
  function addFinance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = parseDemoAmount(amount);
    if (value === null) { setMessage("أدخل مبلغًا موجبًا بحد أقصى مليون جنيه في النموذج."); return; }
    if (kind === "payment" && value > totals.remaining) { setMessage("دفعة الأتعاب لا تتجاوز الرصيد المتبقي في هذا النموذج."); return; }
    setFinance(records => [...records, {
      id: `DEMO-FIN-${records.length + 1}`, label: kind === "payment" ? "دفعة إضافية — محاكاة" : "مصروف ميداني — محاكاة", kind, amount: value, date: "2026-12-26",
    }]);
    setAmount(""); setMessage("تمت إضافة السجل إلى هذه الجولة فقط، دون حفظ في حساب أو إرسال أي بيانات.");
  }
  const financeCards = <div className={styles.metrics}><Metric label="الأتعاب المتفق عليها" value={money(totals.agreed)}/><Metric label="المدفوع" value={money(totals.paid)}/><Metric label="المتبقي" value={money(totals.remaining)}/><Metric label="المصروفات (مستقلة)" value={money(totals.expenses)}/></div>;
  const sections: Record<Section, ReactNode> = {
    overview: <><div className={styles.hero}><div><small>ملف مترابط واحد · تاريخ العرض {demoOffice.date}</small><h2>إدارة مكتب المحاماة من مكان واحد</h2><p>ابدأ من ملف القضية، وافتح الموكل والجلسات والمستندات والمهام والأتعاب المرتبطة بها.</p><button className={styles.primary} onClick={() => navigate("matter")}>افتح ملف القضية <ArrowUpLeft size={18}/></button></div><div className={styles.seal}><Scale size={54}/><span>عرض تفاعلي</span></div></div><div className={styles.metrics}><Metric label="الموكلون" value="1"/><Metric label="القضايا القائمة" value="1"/><Metric label="الجلسات القادمة" value="1"/><Metric label="المهام المفتوحة" value={pending}/></div><Card title="مسار تجربة مدته خمس دقائق"><ol className={styles.guide}><li><button onClick={() => navigate("matter")}>١. استعرض ملف القضية والموكل.</button></li><li><button onClick={() => navigate("hearings")}>٢. راجع الجلسة وقرارها والموعد القادم.</button></li><li><button onClick={() => navigate("documents")}>٣. افتح عقدًا أو إيصالًا تدريبيًا.</button></li><li><button onClick={() => navigate("tasks")}>٤. جرّب إتمام مهمة افتراضية.</button></li><li><button onClick={() => navigate("finance")}>٥. تابع الأتعاب وسجّل مصروفًا تجريبيًا.</button></li></ol></Card></>,
    matter: <><Card title={demoOffice.case.title}><Info items={[["رقم الملف",demoOffice.case.number],["نوع الدعوى",demoOffice.case.type],["الحالة",demoOffice.case.status],["المحكمة",demoOffice.case.court],["الموكل",demoOffice.case.client],["الخصم",demoOffice.case.opponent],["المحامي المسؤول",demoOffice.case.lawyer],["تاريخ القيد",demoOffice.case.filing],["القيمة المطالب بها",money(demoOffice.case.claimAmount)]]}/><h4>ملخص الوقائع الاصطناعية</h4><p>{demoOffice.case.facts}</p><h4>الإجراء التالي</h4><p>{demoOffice.case.nextAction}</p><div className={styles.actions}>{(["client","hearings","documents","tasks","finance"] as const).map(next => <button key={next} onClick={() => navigate(next)}>{nav.find(row => row.id === next)?.label}</button>)}</div></Card>{financeCards}</>,
    hearings: <Card title="رول الجلسات — القضية DEMO-2026-001">{demoOffice.hearings.map(row => <div className={styles.record} key={row.date}><div><strong>{row.date} · {row.time}</strong><p>{row.result}</p></div><span className={styles.badge}>{row.status}</span></div>)}<button className={styles.secondary} onClick={() => navigate("matter")}>رجوع لملف القضية</button></Card>,
    client: <Card title={demoOffice.client.name}><Info items={[["مرجع الموكل",demoOffice.client.reference],["البريد",demoOffice.client.email],["الهاتف",demoOffice.client.phone],["التوكيل",demoOffice.client.poa],["الحالة",demoOffice.client.status]]}/><button className={styles.secondary} onClick={() => navigate("matter")}>افتح القضية المرتبطة</button></Card>,
    tasks: <Card title="المهام ومتابعة الإجراءات"><p>التغيير في هذه الجولة محلي ومؤقت؛ لا يرسل إعلانًا أو تكليفًا حقيقيًا.</p>{tasks.map(task => <div className={styles.record} key={task.id}><label className={styles.task}><input type="checkbox" checked={task.done} onChange={() => setTasks(rows => rows.map(row => row.id === task.id ? {...row, done: !row.done} : row))}/><span><strong>{task.title}</strong><small>{task.assignee} · {task.due}</small></span></label><span className={styles.badge}>{task.done ? "مكتملة" : "مفتوحة"}</span></div>)}</Card>,
    documents: <Card title="أرشيف القضية الافتراضية"><p>المستندات التالية ملفات PDF تدريبية فعلية تحمل علامة أنها غير صالحة للاستخدام الرسمي.</p>{demoOffice.documents.map(document => <div className={styles.record} key={document.path}><div><strong>{document.title}</strong><p>{document.detail}</p></div><a className={styles.secondary} href={document.path} download>نزّل PDF</a></div>)}</Card>,
    finance: <>{financeCards}<Card title="سجل الأتعاب والمصروفات — عرض اصطناعي">{finance.map(row => <div className={styles.record} key={row.id}><div><strong>{row.label}</strong><p>{row.date} · {row.kind === "payment" ? "أتعاب" : "مصروف"}</p></div><strong>{money(row.amount)}</strong></div>)}<form className={styles.form} onSubmit={addFinance}><label>نوع العملية<select value={kind} onChange={event => setKind(event.target.value as DemoFinanceKind)}><option value="expense">مصروف ميداني</option><option value="payment">دفعة أتعاب</option></select></label><label>المبلغ بالجنيه<input type="text" inputMode="decimal" value={amount} onChange={event => setAmount(event.target.value)} placeholder="350" maxLength={10} required/></label><button className={styles.primary} type="submit">أضف للسجل التجريبي</button></form></Card></>,
    library: <Card title="البحث في المكتبة القانونية"><p>أمثلة على تنظيم المصدر ورقم القانون وتاريخ سريانه. افتح المصدر الرسمي قبل أي استشهاد. التغطية القانونية التي لم تُعتمد بعد ليست جزءًا من نتيجة فعلية للديمو.</p><Info items={[["نوع السجل","قانون / حكم / قرار"],["تاريخ السريان","يُراجع على تاريخ الواقعة"],["المصدر","رابط النسخة المنشورة عند توافرها"]]}/><button className={styles.secondary} onClick={() => navigate("rajih")}>اعرف طريقة عمل راجح</button></Card>,
    rajih: <Card title="راجح | الذكاء القانوني"><p>يبحث راجح داخل المصادر المعتمدة، ويربط الاستشهاد بالنص وتاريخ السريان، ويطلب المعلومات الناقصة بدل اختلاق نتيجة. هذه الجولة توضح مسار العمل فقط؛ لا تستدعي نموذج ذكاء اصطناعي ولا تحلل قضية.</p><ol className={styles.guide}><li>إدخال وقائع القضية كنص أو PDF ومراجعة النص المستخرج.</li><li>تحديد تاريخ الواقعة والمواد المعنية.</li><li>التحقق من سند الاستشهاد؛ الامتناع عند نقص السند.</li><li>مراجعة المحامي قبل الاعتماد.</li></ol><p className={styles.warning}>قبول التحليل القانوني الحي منفصل عن هذه الجولة.</p></Card>,
    team: <Card title="توزيع المسؤوليات">{demoOffice.team.map(member => <div className={styles.record} key={member.name}><div><strong>{member.name}</strong><p>{member.responsibility}</p></div><span className={styles.badge}>{member.role}</span></div>)}<p>أدوار توضيحية بلا حسابات حقيقية أو دعوات أو صلاحيات منصة.</p></Card>,
    reports: <><div className={styles.metrics}><Metric label="إجمالي الملفات" value="1"/><Metric label="الجلسات المسجلة" value={demoOffice.hearings.length}/><Metric label="المهام المكتملة" value={tasks.length - pending}/><Metric label="المستندات" value={demoOffice.documents.length}/></div>{financeCards}<Card title="قراءة المؤشرات"><p>الأرقام مشتقة من نفس سجلات الجولة وتتغير عندما تحدث مهمة أو تسجل مصروفًا. ليست تقارير حقيقية لأي مكتب.</p></Card></>,
    admin: <Card title="إدارة المكتب التجريبي"><Info items={[["المكتب",demoOffice.name],["الترخيص","عرض فقط"],["البيانات","اصطناعية بالكامل"],["إدارة المطور","مستقلة وغير متاحة للزائر"],["مدة التغييرات","الجولة الحالية فقط"]]}/><p>لا يمكن تعديل حساب أو كلمة مرور أو دور أو ترخيص من هنا. للحساب الحقيقي ادخل من بوابة تسجيل الدخول.</p><button className={styles.secondary} onClick={reset}>إعادة ضبط بيانات العرض</button></Card>,
    mobile: <><Card title="محامي المكتب أثناء العمل خارج المكتب"><p>في هذه المحاكاة افتح القضية من الهاتف، راجع الجلسة والمهام، وأضف مصروفًا افتراضيًا من نفس العرض. في الحساب الحقيقي يلزم اتصال الإنترنت وصلاحية المكتب؛ المصروفات والأتعاب تخضع للأدوار المعتمدة.</p><div className={styles.actions}><button onClick={() => navigate("matter")}>القضية</button><button onClick={() => navigate("hearings")}>الجلسات</button><button onClick={() => navigate("finance")}>مصروفات وأتعاب</button><button onClick={() => setNotification(true)}>جرّب عرض تذكير</button></div>{notification && <p role="status" className={styles.warning}>محاكاة: لديك موعد قادم في مساحة عملك. لا إرسال Push أو بيانات حقيقية.</p>}<Link href="/install" className={styles.secondary}>دليل تثبيت التطبيق الحقيقي على الهاتف</Link></Card></>,
  };
  return <div className={styles.workspace} dir="rtl">
    <header className={styles.header}><AxiaBrandLogo size="sm" showSubtitle={false}/><OfficeGuide demo onNavigate={tab=>navigate(tab==="matters"?"matter":tab==="clients"?"client":tab==="administration"?"admin":tab)}/><div className={styles.headerActions}><button type="button" aria-label="تبديل المظهر" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>{resolvedTheme === "dark" ? <Sun size={19}/> : <Moon size={19}/>}</button><Link href="/login" className={styles.secondary}>الدخول الفعلي</Link></div></header>
    <div className={styles.notice}>مكتب تجريبي بقضية واحدة. استخدم بيانات خيالية فقط. تُمسح تغييرات الجولة عند إعادة التحميل.</div>
    <div className={styles.layout}>
      <aside className={styles.sidebar}><h2>{demoOffice.name}</h2><nav aria-label="أقسام العرض">{nav.map(({id,label,Icon}) => <button key={id} type="button" aria-current={section === id ? "page" : undefined} onClick={() => navigate(id)}><Icon size={19} aria-hidden="true"/><span>{label}</span></button>)}</nav><button type="button" className={styles.reset} onClick={reset}><RotateCcw size={18}/> إعادة البدء</button></aside>
      <main className={styles.content} id="demo-content"><div className={styles.sectionHeading}><div><span>AXIA Legal / عرض المكتب</span><h1>{active.label}</h1></div><span className={styles.badge}>عرض تدريبي</span></div>{message && <p role="status" className={styles.warning}>{message}</p>}{sections[section]}</main>
    </div>
  </div>;
}
