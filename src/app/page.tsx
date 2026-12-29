import { redirect } from "next/navigation";
import OfficeWorkspace from "@/components/office-workspace";
import { resolvePlatformContext } from "@/lib/api/platform";
import { resolveWorkspace } from "@/lib/api/workspace";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { getOfficeMfaConfig, resolveOfficeMfaContext } from "@/lib/api/office-mfa";
import { OfficeMfaGate, OfficeMfaWorkspaceBoundary } from "@/components/office-mfa-workspace-boundary";

export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const { workspace } = await searchParams;
  // Navigation only: the existing server/RPC guards remain the source of authority.
  // Explicit office navigation retains the current user's own membership checks.
  if (workspace !== "1") {
    const platform = await resolvePlatformContext(true);
    if (platform.ok) redirect("/platform");
  }
  if (getSupabasePublicConfig()) {
    const access = await resolveWorkspace();
    if (!access.ok && access.code === "MFA_REQUIRED") return <OfficeMfaGate />;
    if (access.ok && getOfficeMfaConfig()) {
      const mfa = await resolveOfficeMfaContext(null, access.supabase);
      if (mfa.ok && mfa.state === "required") return <OfficeMfaGate />;
      if (mfa.ok && mfa.state === "ready") return <OfficeMfaWorkspaceBoundary><OfficeWorkspace /></OfficeMfaWorkspaceBoundary>;
      if (!mfa.ok && mfa.code !== "FORBIDDEN") return <main dir="rtl" className="grid min-h-dvh place-items-center p-4"><p role="alert">تعذر التحقق من أمان الجلسة. أعد تحميل الصفحة أو راجع إدارة المكتب.</p></main>;
    }
  }
  return <OfficeWorkspace />;
}
