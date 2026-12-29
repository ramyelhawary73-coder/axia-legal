import { NextResponse } from "next/server";
import { apiError, workspaceErrorResponse } from "@/lib/api/errors";
import { canPreviewDocument, documentContentDisposition, documentDownloadName } from "@/lib/document-download-name";
import { isUuid } from "@/lib/api/validation";
import { resolveWorkspace } from "@/lib/api/workspace";

const BUCKET = "legal-documents";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0", "Referrer-Policy": "no-referrer", "Vary": "Accept, Cookie" };

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const workspace = await resolveWorkspace(request);
  if (!workspace.ok) return workspaceErrorResponse(workspace.code);

  const { id } = await context.params;
  if (!isUuid(id)) return apiError("VALIDATION_ERROR", "معرّف المستند غير صالح.", 400);

  const { data: document, error } = await workspace.supabase
    .from("documents")
    .select("id,title,storage_path,mime_type,matter_id")
    .eq("organization_id", workspace.organizationId)
    .eq("id", id)
    .maybeSingle();

  if (error) return apiError("QUERY_FAILED", "تعذر تحميل بيانات المستند.", 502);
  if (!document) return apiError("NOT_FOUND", "المستند غير موجود أو غير متاح.", 404);
  const path = String(document.storage_path);
  const parts = path.split("/");
  if (parts.length !== 3 || parts[0] !== workspace.organizationId ||
      parts[1] !== (document.matter_id ?? "general") || !parts[2] || parts[2] === "." || parts[2] === "..") {
    return apiError("FORBIDDEN", "مسار المستند غير متاح لهذا المكتب.", 403);
  }
  const mode = new URL(request.url).searchParams.get("mode");
  const inline = mode === "preview";
  const mimeType = String(document.mime_type);
  if (inline && !canPreviewDocument(mimeType)) return apiError("VALIDATION_ERROR", "هذا النوع متاح للتنزيل فقط.", 400);

  const legacyDownload = !mode && request.headers.get("accept") === "application/json";
  const filename = documentDownloadName(id, String(document.title), path, mimeType);
  if (legacyDownload) {
    if (workspace.mfaProtected) {
      // Compatibility JSON contains only a same-origin authenticated endpoint.
      return NextResponse.json({
        url: `/api/documents/${encodeURIComponent(id)}/download?mode=download`,
        expiresIn: null, requiresSession: true, title: document.title, mimeType,
      }, { headers: privateHeaders });
    }
    // Preserve the old contract for a legacy, non-opted-in office only.
    const legacyName = /^[a-z0-9 _.-]+$/i.test(filename)
      ? filename : `AXIA-document-${id.slice(0, 8)}.${filename.split(".").pop()}`;
    const { data: signed, error: signedError } = await workspace.supabase.storage
      .from(BUCKET).createSignedUrl(path, 60, { download: legacyName });
    if (signedError || !signed?.signedUrl) return apiError("FORBIDDEN", "تعذر إصدار رابط تنزيل للمستند.", 403);
    return NextResponse.json({ url: signed.signedUrl, expiresIn: 60, title: document.title, mimeType }, { headers: privateHeaders });
  }

  // The session-bound SDK stream calls Storage with the current user's JWT.
  // No signed token, no elevated service role, and no whole-file server buffering.
  try {
    const result = await workspace.supabase.storage.from(BUCKET)
      .download(path, {}, { cache: "no-store", signal: request.signal }).asStream();
    if (result.error || !result.data) return apiError("FORBIDDEN", "تعذر تحميل الملف. تحقق من صلاحية الجلسة والمستند.", 403);
    return new NextResponse(result.data, {
      headers: {
        ...privateHeaders,
        "Content-Disposition": documentContentDisposition(filename, inline),
        "Content-Type": inline ? mimeType : "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return apiError("QUERY_FAILED", "تعذر استرجاع الملف من الأرشيف.", 502);
  }
}
