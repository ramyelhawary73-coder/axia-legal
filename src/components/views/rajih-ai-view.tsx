"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import styles from "./rajih-ai-view.module.css";
import { RAJIH_NAME_AR, RAJIH_DESCRIPTOR_AR, RAJIH_BRAND_AR } from "@/lib/rajih/brand";
import { caseTextIssue } from "@/lib/rajih/pdf-text";
import { CASE_TEXT_LIMIT } from "@/lib/rajih/case-review";
import type { RajihAnswer, RajihCitation } from "@/lib/rajih/policy";
import {
  ArrowDown, ArrowLeft, ArrowUp, BookOpen, Check, ChevronDown, Clipboard,
  FilePenLine, FileSearch, FileUp, Keyboard, Loader2, Scale, ShieldCheck, X,
} from "lucide-react";

let messageSequence = 100;
function nextMessageId(prefix: string) {
  messageSequence += 1;
  return `${prefix}-${messageSequence}`;
}

type Message = {
  id: string;
  sender: "user" | "rajih";
  text: string;
  citations?: RajihCitation[];
  missingInformation?: string[];
  caseReview?: boolean;
};

const samplePrompts = [
  {
    title: "بحث في مادة قانونية",
    description: "حدّد القانون والمادة واطلب نصها ومصدرها.",
    query: "ما نص المادة [رقم المادة] من القانون رقم [رقم القانون] لسنة [السنة]؟ اذكر المصدر وتاريخ السريان المتاح.",
    icon: BookOpen,
  },
  {
    title: "تحليل واقعة افتراضية",
    description: "جرّب مثالًا يربط الوقائع بالنص والإحالات.",
    query: "في واقعة افتراضية، تم القبض على شخص خارج حالة التلبس. ما النصوص ذات الصلة في قانون الإجراءات الجنائية رقم ١٧٤ لسنة ٢٠٢٥، وما المعلومات الناقصة للتقييم؟",
    icon: FileSearch,
  },
  {
    title: "إعداد مسودة قانونية",
    description: "ابدأ بهيكل مذكرة وحدّد الوقائع والسند.",
    query: "اقترح هيكلًا لمذكرة أولية بشأن [الموضوع]. الوقائع المتاحة: [الوقائع]. بيّن المواد ذات الصلة والمعلومات اللازمة قبل استكمال المسودة.",
    icon: FilePenLine,
  },
];

function readableAnswer(text: string) {
  return text.replace(/\\n/g, "\n").replace(/\\[ \t]*$/gm, "").trim();
}

export function RajihAiView() {
  const [messages, setMessages] = useState<Message[]>([]);
  const thread = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const caseDialog = useRef<HTMLDialogElement>(null);
  const toolsDialog = useRef<HTMLDialogElement>(null);
  const requestInFlight = useRef(false);
  const followLatest = useRef(true);
  const [atEnd, setAtEnd] = useState(true);
  const [copyStatus, setCopyStatus] = useState("");
  const [inputPrompt, setInputPrompt] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [caseText, setCaseText] = useState("");
  const [caseConsent, setCaseConsent] = useState(false);
  const [isReadingPdf, setIsReadingPdf] = useState(false);
  const [pdfStatus, setPdfStatus] = useState("");
  const [suspectPdfText, setSuspectPdfText] = useState<string | null>(null);
  const textIssue = caseTextIssue(caseText) ?? (suspectPdfText !== null && caseText.trim() === suspectPdfText.trim()
    ? "تعذر ضمان ترتيب الحروف في الملف. صحّح النص بمقارنته بالأصل قبل الإرسال." : undefined);

  const loadPdf = async (file: File) => {
    setIsReadingPdf(true);
    setCaseConsent(false);
    setPdfStatus("");
    setSuspectPdfText(null);
    setCaseText("");
    try {
      const { readCasePdf } = await import("@/lib/rajih/read-case-pdf");
      const extracted = await readCasePdf(file);
      setCaseText(extracted.text);
      setSuspectPdfText(extracted.suspectPages.length ? extracted.text : null);
      setPdfStatus(extracted.suspectPages.length
        ? `تحذير: لا يمكن ضمان صحة استخراج الصفحات (${extracted.suspectPages.join("، ")}). قارن النص بالأصل وصحّحه قبل الموافقة.`
        : "تم استخراج النص. راجعه قبل الإرسال.");
    } catch (error) {
      setPdfStatus(error instanceof Error ? error.message : "تعذرت قراءة ملف PDF.");
    } finally {
      setIsReadingPdf(false);
    }
  };

  const handleSend = async (review = false) => {
    const text = (review ? caseText : inputPrompt).trim();
    if (!text || requestInFlight.current) return;
    if (review && (!caseConsent || isReadingPdf || textIssue || text.length > CASE_TEXT_LIMIT)) return;

    requestInFlight.current = true;
    followLatest.current = true;
    setMessages((previous) => [...previous, {
      id: nextMessageId("usr"),
      sender: "user",
      text: review ? "طلب تحليل وقائع القضية" : text,
      caseReview: review,
    }]);
    if (review) {
      setCaseConsent(false);
      caseDialog.current?.close();
    }
    if (!review) setInputPrompt("");
    setIsTyping(true);

    const timeout = AbortSignal.timeout(55_000);
    try {
      const response = await fetch("/api/rajih", {
        method: "POST",
        signal: timeout,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(review ? { caseText: text, caseConsent } : {
          prompt: text,
          previousQuestions: messages
            .filter((message) => message.sender === "user" && !message.caseReview)
            .slice(-3)
            .map((message) => message.text.slice(0, 1_200)),
        }),
      });
      const result = (await response.json().catch(() => null)) as
        | (Partial<RajihAnswer> & { error?: string })
        | null;

      const baseText =
        result?.answer ??
        result?.error ??
        "تعذر إتمام الطلب الآن. حاول مرة أخرى بعد قليل.";
      setMessages((previous) => [
        ...previous,
        {
          id: nextMessageId("raj"),
          sender: "rajih",
          text: readableAnswer(baseText),
          citations: result?.citations,
          missingInformation: result?.missingInformation,
        },
      ]);
    } catch {
      setMessages((previous) => [
        ...previous,
        {
          id: nextMessageId("raj"),
          sender: "rajih",
          text: timeout.aborted
            ? "استغرق اتصال راجح وقتاً أطول من المتوقع. حاول مجدداً."
            : "تعذر الاتصال بخادم راجح. حاول مجدداً.",
        },
      ]);
    } finally {
      requestInFlight.current = false;
      setIsTyping(false);
    }
  };

  const goToLatest = () => {
    const element = thread.current;
    if (!element) return;
    followLatest.current = true;
    element.scrollTop = element.scrollHeight;
    setAtEnd(true);
  };

  useLayoutEffect(() => {
    const element = thread.current;
    if (element && followLatest.current) element.scrollTop = element.scrollHeight;
  }, [messages, isTyping]);

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
      if (document.querySelector("dialog[open]")) return;
      if (event.code === "KeyJ") {
        event.preventDefault();
        composer.current?.focus({ preventScroll: true });
      }
      if (event.code === "KeyU") {
        event.preventDefault();
        caseDialog.current?.showModal();
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  const loadPrompt = (query: string) => {
    setInputPrompt((draft) => draft === query ? draft : draft.trim() ? `${draft.trimEnd()}\n\n${query}` : query);
    toolsDialog.current?.close();
    composer.current?.focus({ preventScroll: true });
  };

  const copyAnswer = async (message: Message) => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopiedId(message.id);
      setCopyStatus("تم نسخ الإجابة.");
    } catch {
      setCopyStatus("تعذّر النسخ. تقدر تحدد النص وتنسخه يدويًا.");
    }
  };

  const openCitation = (id: string) => {
    const detail = document.getElementById(id);
    const element = thread.current;
    if (!(detail instanceof HTMLDetailsElement) || !element) return;
    detail.open = true;
    detail.querySelector("summary")?.focus({ preventScroll: true });
    element.scrollTop += detail.getBoundingClientRect().top - element.getBoundingClientRect().top - 12;
  };

  const promptCards = samplePrompts.map(({ title, description, query, icon: Icon }) => (
    <button key={title} type="button" className={styles.promptCard} disabled={isTyping} onClick={() => loadPrompt(query)}>
      <span className={styles.cardIcon}><Icon size={19} aria-hidden="true" /></span>
      <span><strong>{title}</strong><small>{description}</small></span>
      <ArrowLeft size={15} aria-hidden="true" />
    </button>
  ));

  const keys = (
    <dl className={styles.keys}>
      <div><dt>التركيز على السؤال</dt><dd><kbd>Alt</kbd> + <kbd>J</kbd></dd></div>
      <div><dt>فتح تحليل قضية</dt><dd><kbd>Alt</kbd> + <kbd>U</kbd></dd></div>
      <div><dt>إرسال من خانة السؤال</dt><dd><kbd>Enter</kbd></dd></div>
      <div><dt>سطر جديد</dt><dd><kbd>Shift</kbd> + <kbd>Enter</kbd></dd></div>
    </dl>
  );

  return (
    <section className={styles.workspace} aria-labelledby="rajih-title" dir="rtl">
      <header className={styles.header}>
        <span className={styles.brandIcon}><Scale size={24} aria-hidden="true" /></span>
        <div className={styles.identity}>
          <h1 id="rajih-title" aria-label={RAJIH_BRAND_AR}>{RAJIH_NAME_AR}<span className={styles.brandDescriptor}>{RAJIH_DESCRIPTOR_AR}</span></h1>
          <p>مساعد البحث والتحليل القانوني</p>
        </div>
        <button type="button" className={styles.primary} onClick={() => caseDialog.current?.showModal()} aria-keyshortcuts="Alt+U">
          <FileUp size={17} aria-hidden="true" /> تحليل قضية
        </button>
        <button type="button" className={styles.toolsButton} onClick={() => toolsDialog.current?.showModal()} aria-label="الأدوات والاختصارات">
          <Keyboard size={19} aria-hidden="true" />
        </button>
      </header>

      <div className={styles.layout}>
        <aside className={styles.rail} aria-label="بدايات جاهزة">
          <h2>ابدأ من قالب</h2>
          <div className={styles.cards}>{promptCards}</div>
          <div className={styles.keyPanel}>
            <h2><Keyboard size={18} aria-hidden="true" /> اختصارات لوحة المفاتيح</h2>
            {keys}
          </div>
        </aside>

        <div className={styles.chat}>
          <header className={styles.chatHeader}>
            <h2>جلسة البحث</h2>
            {!atEnd && <button type="button" className={styles.latest} onClick={goToLatest}><ArrowDown size={16} aria-hidden="true" /> آخر الرسائل</button>}
            <span><ShieldCheck size={15} aria-hidden="true" /> للمراجعة القانونية</span>
          </header>

          <div className={styles.threadFrame}>
            <div ref={thread} className={styles.thread} role="log" tabIndex={0} aria-label="رسائل راجح" onScroll={(event) => {
              const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
              const nearEnd = scrollHeight - scrollTop - clientHeight < 48;
              followLatest.current = nearEnd;
              setAtEnd(nearEnd);
            }}>
              {messages.length === 0 && (
                <div className={styles.empty}>
                  <span><BookOpen size={29} aria-hidden="true" /></span>
                  <h3>ابدأ بسؤالك القانوني</h3>
                  <p>اذكر رقم القانون والمادة إن أمكن. راجع النصوص والإحالات قبل الاعتماد على أي تحليل.</p>
                </div>
              )}
              {messages.map((message) => {
                const isRajih = message.sender === "rajih";
                return (
                  <article className={isRajih ? styles.answer : styles.question} key={message.id}>
                    <div className={styles.messageLabel}>{isRajih ? <><Scale size={15} aria-hidden="true" /> راجح</> : "أنت"}</div>
                    <div className={styles.messageText}>
                      {message.text.split(/\n+/).filter(Boolean).map((line, index) => {
                        const heading = isRajih ? line.match(/^(?:\*\*)?([^:：]{2,48})[:：](?:\*\*)?(.*)$/) : null;
                        const content = heading ? heading[2].trimStart() : line;
                        return <p key={index}>
                          {heading && <strong>{heading[1].replace(/\*\*/g, "")}{content ? " " : ""}</strong>}
                          {content.split(/(\[\d+\])/).map((part, partIndex) => {
                            const number = /^\[(\d+)\]$/.exec(part)?.[1];
                            return number && message.citations?.some((citation) => citation.reference === Number(number))
                              ? <button key={partIndex} type="button" className={styles.refMarker} aria-label={`افتح الإحالة ${number}`} onClick={() => openCitation(`${message.id}-ref-${number}`)}>{number}</button>
                              : part;
                          })}
                        </p>;
                      })}
                    </div>
                    {Boolean(message.missingInformation?.length) && (
                      <ul className={styles.missing}>{message.missingInformation?.map((item) => <li key={item}>{item}</li>)}</ul>
                    )}
                    {Boolean(message.citations?.length) && (
                      <div className={styles.sources}>
                        <h3><BookOpen size={16} aria-hidden="true" /> المصادر القانونية</h3>
                        {message.citations?.map((citation, index) => {
                          const reference = citation.reference ?? index + 1;
                          const article = /^(?:[^\n]*\n)?\s*([\d٠-٩]+):/u.exec(citation.excerpt)?.[1];
                          return (
                            <details id={`${message.id}-ref-${reference}`} className={styles.source} key={reference}>
                              <summary>
                                <span className={styles.sourceIndex}>{reference}</span>
                                <span><strong>{article ? `المادة ${article} · ` : ""}{citation.title}</strong><small>{citation.version} · {citation.sourceAuthority}</small></span>
                                <ChevronDown size={17} aria-hidden="true" />
                              </summary>
                              <div className={styles.sourceBody}>
                                <blockquote>{citation.excerpt}</blockquote>
                                {(citation.effectiveFrom || citation.effectiveTo) && <p>{citation.effectiveFrom && `تاريخ السريان المسجّل ${citation.effectiveFrom}`}{citation.effectiveTo && ` حتى ${citation.effectiveTo}`}</p>}
                                {citation.sourceUrl && /^https?:\/\//i.test(citation.sourceUrl)
                                  ? <a href={citation.sourceUrl} target="_blank" rel="noopener noreferrer">فتح المرجع القانوني</a>
                                  : <p>رابط النشر الرسمي غير متاح في المكتبة. راجع النص وتعديلاته قبل اعتماد حالة السريان.</p>}
                              </div>
                            </details>
                          );
                        })}
                      </div>
                    )}
                    {isRajih && <button type="button" className={styles.copy} onClick={() => void copyAnswer(message)}>
                      {copiedId === message.id ? <Check size={15} aria-hidden="true" /> : <Clipboard size={15} aria-hidden="true" />}
                      {copiedId === message.id ? "تم النسخ" : "نسخ الإجابة"}
                    </button>}
                  </article>
                );
              })}
              {isTyping && <p className={styles.loading}><Loader2 size={17} className="animate-spin" aria-hidden="true" /> يجري البحث في المصادر…</p>}
            </div>
          </div>

          <footer className={styles.composer}>
            <form onSubmit={(event) => { event.preventDefault(); void handleSend(); }}>
              <textarea ref={composer} aria-label="سؤالك القانوني" aria-keyshortcuts="Alt+J" value={inputPrompt} maxLength={8_000}
                onChange={(event) => setInputPrompt(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
                  event.preventDefault();
                  void handleSend();
                }}
                rows={2} placeholder="اكتب سؤالك القانوني…" />
              <button type="submit" className={styles.send} disabled={!inputPrompt.trim() || isTyping} aria-label="إرسال السؤال">
                <ArrowUp size={21} aria-hidden="true" />
              </button>
            </form>
            <p>استخدم البحث العام من غير بيانات الموكلين.</p>
            <span className="sr-only" role="status">{copyStatus}</span>
          </footer>
        </div>
      </div>

      <dialog ref={toolsDialog} className={styles.dialog} aria-labelledby="rajih-tools-title">
        <div className={styles.dialogHeader}>
          <h2 id="rajih-tools-title">الأدوات والاختصارات</h2>
          <button type="button" aria-label="إغلاق الأدوات" onClick={() => toolsDialog.current?.close()}><X size={20} aria-hidden="true" /></button>
        </div>
        <div className={styles.dialogBody}><div className={styles.cards}>{promptCards}</div>{keys}</div>
      </dialog>

      <dialog ref={caseDialog} className={styles.dialog} aria-labelledby="rajih-case-title">
        <div className={styles.dialogHeader}>
          <h2 id="rajih-case-title">تحليل قضية من نص أو PDF</h2>
          <button type="button" aria-label="إغلاق تحليل القضية" onClick={() => caseDialog.current?.close()}><X size={20} aria-hidden="true" /></button>
        </div>
        <form className={styles.dialogBody} onSubmit={(event) => { event.preventDefault(); void handleSend(true); }}>
          <label className={styles.fileLabel}>
            <FileUp size={21} aria-hidden="true" />
            <span><strong>اختيار PDF نصّي</strong><small>حتى 30 صفحة و10 ميغابايت</small></span>
            <input type="file" aria-label="اختيار PDF نصّي" accept=".pdf,application/pdf" disabled={isTyping || isReadingPdf}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) void loadPdf(file);
              }} />
          </label>
          <p role="status" className={styles.pdfStatus}>{isReadingPdf ? "يجري استخراج النص داخل المتصفح…" : pdfStatus}</p>
          <label className={styles.caseLabel}>
            الصق الوقائع أو راجع النص المستخرج
            <textarea value={caseText} onChange={(event) => { setCaseText(event.target.value); setCaseConsent(false); }}
              rows={6} maxLength={CASE_TEXT_LIMIT} disabled={isTyping || isReadingPdf} />
          </label>
          {textIssue && <p role="alert" className={styles.pdfStatus}>{textIssue}</p>}
          <label className={styles.consent}>
            <input type="checkbox" checked={caseConsent} onChange={(event) => setCaseConsent(event.target.checked)} disabled={isTyping || isReadingPdf || Boolean(textIssue)} />
            راجعت النص وأزلت بيانات الموكلين غير اللازمة، وأوافق على إرساله لمزوّد التحليل. يبقى الـPDF الأصلي داخل المتصفح.
          </label>
          <button type="submit" className={styles.primary} disabled={!caseText.trim() || !caseConsent || isTyping || isReadingPdf || Boolean(textIssue)}>حلّل القضية</button>
        </form>
      </dialog>
    </section>
  );
}
