import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { OfficeMfaPanel } from "@/components/office-mfa-panel";
import { OfficeMfaWorkspaceBoundary } from "@/components/office-mfa-workspace-boundary";
import AcceptStaffInvitation from "@/app/invitations/accept/page";
function DummyWorkspace() {
  useEffect(() => () => { document.body.dataset.workspaceUnmounted = "yes"; }, []);
  return <div data-testid="private-fixture">بيانات اصطناعية للمكتب</div>;
}
function Fixture() {
  const [verified, setVerified] = useState(false);
  const mode = new URLSearchParams(location.search).get("mode");
  if (mode === "invitation" || location.pathname === "/invitations/accept") return <AcceptStaffInvitation />;
  if (mode === "boundary") return <OfficeMfaWorkspaceBoundary><DummyWorkspace /></OfficeMfaWorkspaceBoundary>;
  return <main dir="rtl" className="grid min-h-dvh place-items-center bg-[var(--bg)] p-4 text-[var(--text)]">
    {verified ? <p role="status">تم التحقق في الاختبار</p> : <OfficeMfaPanel onVerified={() => setVerified(true)} />}
  </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
