import { resolvePlatformContext } from "@/lib/api/platform";
import { resolveWorkspace } from "@/lib/api/workspace";
import { openOfficePack } from "@/lib/legal-templates/office-pack";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const fail = (status: number) => new Response(null, { status, headers });
let cached: Awaited<ReturnType<typeof openOfficePack>> | undefined;

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    // Only the bundled blank templates can be read via this path. No tenant queries.
    if (params.get("scope") === "platform") {
      const platform = await resolvePlatformContext();
      if (!platform.ok || platform.state !== "ready" ||
          platform.userId !== process.env.AXIA_LIBRARY_PLATFORM_OWNER) return fail(403);
    } else {
      const office = await resolveWorkspace(request, { requireSingleActiveOffice: true });
      if (!office.ok || !["owner", "admin", "lawyer"].includes(office.role)) return fail(403);
    }
    const secret = process.env.AXIA_OFFICE_FORMS_KEY;
    if (!secret) return fail(503);
    cached ??= await openOfficePack(Buffer.from(secret, "base64"));
    const id = params.get("id");
    if (id === null) return Response.json(cached.index, { headers });
    if (!/^AX-[A-Z0-9-]{3,48}$/.test(id)) return fail(400);
    const file = cached.word(id);
    if (!file) return fail(404);
    return new Response(file, { headers: {
      ...headers,
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": 'attachment; filename="' + id + '.docx"',
    } });
  } catch {
    return fail(503);
  }
}
