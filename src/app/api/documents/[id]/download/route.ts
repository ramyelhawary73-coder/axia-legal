import { NextResponse } from "next/server";
import { apiError, workspaceErrorResponse } from "@/lib/api/errors";
import { canPreviewDocument, documentContentDisposition, documentDownloadName } from "@/lib/document-download-name";
import { isUuid } from "@/lib/api/validation";
import { resolveWorkspace } from "@/lib/api/workspace";

const BUCKET = "legal-documents";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const workspace = await resolveWorkspace(request);
  if (!workspace.ok) return workspaceErrorResponse(workspace.code);

  const { id } = await context.params;
  if (!isUuid(id)) {
    return apiError("VALIDATION_ERROR", "معرّف المستند غير صالح.", 400);
  }

  const { data: document, error } = await workspace.supabase
    .from("documents")
    .select("id,title,storage_path,mime_type")
    .eq("organization_id", workspace.organizationId)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return apiError("QUERY_FAILED", "تعذر تحميل بيانات المستند.", 502);
  }

  if (!document) {
    return apiError("NOT_FOUND", "المستند غير موجود أو غير متاح.", 404);
  }

  const mode = new URL(request.url).searchParams.get("mode");
  const inline = mode === "preview";
  const mimeType = String(document.mime_type);
  if (inline && !canPreviewDocument(mimeType)) {
    return apiError("VALIDATION_ERROR", "هذا النوع متاح للتنزيل فقط.", 400);
  }

  const legacyDownload = !mode && request.headers.get("accept") === "application/json";
  const filename = documentDownloadName(id, String(document.title), String(document.storage_path), mimeType);
  const legacyName = /^[a-z0-9 _.-]+$/i.test(filename)
    ? filename
    : `AXIA-document-${id.slice(0, 8)}.${filename.split(".").pop()}`;
  const { data: signed, error: signedError } = await workspace.supabase.storage
    .from(BUCKET)
    .createSignedUrl(String(document.storage_path), 60, legacyDownload ? { download: legacyName } : undefined);

  if (signedError || !signed?.signedUrl) {
    return apiError("FORBIDDEN", "تعذر إنشاء رابط تنزيل آمن للمستند.", 403);
  }

  if (legacyDownload) {
    return NextResponse.json({
      url: signed.signedUrl,
      expiresIn: 60,
      title: document.title,
      mimeType,
    }, { headers: { "Cache-Control": "private, no-store" } });
  }

  const upstream = await fetch(signed.signedUrl, {
    cache: "no-store",
    signal: request.signal,
  }).catch(() => null);
  if (!upstream?.ok || !upstream.body) {
    return apiError("QUERY_FAILED", "تعذر استرجاع الملف من الأرشيف.", 502);
  }

  return new NextResponse(upstream.body, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": documentContentDisposition(filename, inline),
      "Content-Type": inline ? mimeType : "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
