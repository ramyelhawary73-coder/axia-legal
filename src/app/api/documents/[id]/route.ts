import { NextResponse } from "next/server";
import { apiError, workspaceErrorResponse } from "@/lib/api/errors";
import { isUuid } from "@/lib/api/validation";
import { resolveWorkspace } from "@/lib/api/workspace";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!isUuid(id)) return apiError("VALIDATION_ERROR", "معرّف المستند غير صالح.", 400);

  const workspace = await resolveWorkspace(request);
  if (!workspace.ok) return workspaceErrorResponse(workspace.code);
  if (workspace.role !== "owner" && workspace.role !== "admin") {
    return apiError("FORBIDDEN", "حذف المستند متاح لمالك المكتب ومديره.", 403);
  }

  const { data, error } = await workspace.supabase.rpc("axia_archive_document", {
    target_id: id,
    target_organization_id: workspace.organizationId,
  });
  if (error) return apiError("QUERY_FAILED", "تعذر حذف المستند.", 502);
  if (!data) return apiError("NOT_FOUND", "المستند غير موجود أو غير متاح.", 404);

  return NextResponse.json({ deleted: true });
}
