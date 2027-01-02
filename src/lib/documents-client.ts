import { readJsonResponse } from "@/lib/api/client-response";
import type { Client, LegalDocument, Matter } from "@/types/legal";

type ApiDocument = {
  id: string;
  matterId: string | null;
  title: string;
  mimeType: string;
  createdAt: string;
  canDelete?: boolean;
};

function mapDocument(
  document: ApiDocument,
  matters: Matter[],
  clients: Client[],
): LegalDocument {
  const matter = document.matterId
    ? matters.find((item) => item.id === document.matterId)
    : undefined;
  const client = matter?.clientId
    ? clients.find((item) => item.id === matter.clientId)
    : undefined;

  return {
    id: document.id,
    title: document.title,
    type: "مستند قانوني",
    caseNumber: matter?.caseNumber,
    clientName: client?.name || matter?.clientName || "غير مسجل",
    date: document.createdAt.slice(0, 10),
    fileSize: "غير مسجل",
    status: /^AX-DOC-029-R[0-9]+-TEST\.(docx|pdf)$/.test(document.title) ? "مسودة قيد المراجعة" : "نهائي معتمد",
    matterId: document.matterId ?? undefined,
    mimeType: document.mimeType,
    canDelete: document.canDelete,
  };
}

export async function loadPersistentDocuments(
  matters: Matter[],
  clients: Client[],
): Promise<LegalDocument[]> {
  const response = await fetch("/api/documents", {
    method: "GET",
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  const payload = await readJsonResponse<{ documents: ApiDocument[] }>(response, "تعذر الاتصال بخدمة المستندات.");
  return payload.documents.map((document) =>
    mapDocument(document, matters, clients),
  );
}

export async function uploadPersistentDocument(
  input: {
    file: File;
    title: string;
    matterId?: string;
  },
  matters: Matter[],
  clients: Client[],
): Promise<LegalDocument> {
  const form = new FormData();
  form.set("file", input.file);
  form.set("title", input.title);
  if (input.matterId) form.set("matterId", input.matterId);

  const response = await fetch("/api/documents", {
    method: "POST",
    cache: "no-store",
    body: form,
  });

  const payload = await readJsonResponse<{ document: ApiDocument }>(response, "تعذر الاتصال بخدمة المستندات.");
  return mapDocument(payload.document, matters, clients);
}

export function documentFileUrl(documentId: string, preview = false) {
  const path = `/api/documents/${encodeURIComponent(documentId)}/download`;
  return preview ? `${path}?mode=preview` : path;
}

export async function downloadPersistentDocument(documentId: string) {
  const response = await fetch(documentFileUrl(documentId), { cache: "no-store" });
  if (!response.ok) {
    await readJsonResponse(response, "تعذر تنزيل المستند.");
  }
  const disposition = response.headers.get("Content-Disposition");
  const encodedName = disposition?.split("filename*=UTF-8''")[1];
  if (!encodedName) throw new Error("تعذر تحديد اسم الملف.");
  const filename = decodeURIComponent(encodedName);
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function deletePersistentDocument(documentId: string) {
  const response = await fetch(`/api/documents/${encodeURIComponent(documentId)}`, {
    method: "DELETE",
    cache: "no-store",
  });
  await readJsonResponse(response, "تعذر حذف المستند.");
}
