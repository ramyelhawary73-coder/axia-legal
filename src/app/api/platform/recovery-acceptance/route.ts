import { validateOfficeSnapshot } from "@/lib/office-backup";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { parseControlRequest } from "@/lib/control-center";
import { readPlatformBody } from "@/lib/platform-control";
import { platformError, platformJson, resolvePlatformIdentity } from "@/lib/api/platform";
import { recoveryAllowed, recoveryConfig, recoverySameOrigin, RECOVERY_DEVELOPER, RECOVERY_OFFICE } from "@/lib/recovery-acceptance";

export async function POST(request: Request) {
  const config = recoveryConfig();
  if (!config) return platformError("PLATFORM_DISABLED");
  if (!recoverySameOrigin(request, config.origin)) return platformError("PLATFORM_FORBIDDEN");
  const raw = await readPlatformBody(request);
  const body = raw && parseControlRequest(raw);
  if (!body) return platformError("VALIDATION_ERROR");
  if (!recoveryAllowed(body)) return platformError("PLATFORM_FORBIDDEN");
  const context = await resolvePlatformIdentity(false, RECOVERY_DEVELOPER);
  if (!context.ok) return platformError(context.code);
  if (context.userId !== RECOVERY_DEVELOPER || context.state !== "ready") return platformError("PLATFORM_FORBIDDEN");
  try {
    const { data, error } = await context.supabase.rpc("axia_control", { p_action: body.action, p_office: RECOVERY_OFFICE, p_input: body.input });
    if (error) return platformJson({ code: "CONTROL_REJECTED", error: "لم يكتمل اختبار الاسترداد؛ راجع الصلاحيات والنسخة." }, 403);
    if (body.action === "file") {
      if (data?.path !== body.input.path) return platformError("PLATFORM_UNAVAILABLE");
      const { data: signed, error: signError } = await context.supabase.storage.from("legal-documents").createSignedUrl(data.path, 30);
      const publicConfig = getSupabasePublicConfig();
      if (signError || !signed?.signedUrl || !publicConfig || new URL(signed.signedUrl).origin !== new URL(publicConfig.url).origin) return platformError("PLATFORM_UNAVAILABLE");
      return platformJson({ data: { url: signed.signedUrl } });
    }
    if (body.action === "export") {
      if (data?.version !== 3 || data?.organizationId !== RECOVERY_OFFICE) return platformError("PLATFORM_UNAVAILABLE");
      validateOfficeSnapshot(data); // No foreign or malformed snapshot reaches the browser.
    }
    return platformJson({ data });
  } catch { return platformError("PLATFORM_UNAVAILABLE"); }
}
