"use client";

import { useState, useEffect } from "react";
import { PersistentLegalEditor, type DraftBootstrap } from "@/components/persistent-legal-editor";

import type { LegalRichTextEditorProps } from "./legal-editor/types";
import { LegacyLegalRichTextEditor } from "./legal-editor/legacy-editor";
import { LegalDraftWorkspace } from "./legal-editor/draft-workspace";

export function LegalRichTextEditor(props: LegalRichTextEditorProps) {
  const [state, setState] = useState<DraftBootstrap | "loading" | "legacy" | "error">("loading");
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/drafts", { cache: "no-store", signal: controller.signal }).then(async response => {
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (data.enabled === false) setState("legacy");
      else if (response.ok && data.enabled === true && Array.isArray(data.drafts)) setState(data);
      else setState("error");
    }).catch(() => { if (!controller.signal.aborted) setState("error"); });
    return () => controller.abort();
  }, []);
  if (state === "loading") return <p role="status">جارٍ تحميل حالة حفظ المسودات…</p>;
  if (state === "legacy") return <LegacyLegalRichTextEditor {...props} />;
  if (state === "error") return <p role="alert">تعذر تحميل مسودات المكتب. لم يتم استبدال أو تعديل المسودات المحلية. راجع الاتصال والصلاحية قبل الكتابة.</p>;
  return <PersistentLegalEditor onOpenContract029={props.onOpenContract029} bootstrap={state} clients={props.clients} matters={props.matters ?? []} onClose={props.onCloseEditor}
    renderEditor={workspace => <LegalDraftWorkspace key={workspace.draft.id + ":" + workspace.editorEpoch} {...workspace} />} />;
}
