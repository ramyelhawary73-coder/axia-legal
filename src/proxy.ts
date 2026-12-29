import { NextResponse, type NextRequest } from "next/server";
import { demoPublicGetPaths } from "@/lib/demo/sample-office";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  // Exact synthetic tour routes only. No demo identity authenticates an office.
  if ((request.method === "GET" || request.method === "HEAD") && demoPublicGetPaths.has(request.nextUrl.pathname)) {
    return NextResponse.next();
  }
  if ((request.method === "GET" || request.method === "HEAD") && ["/api/auth-captcha", "/auth-captcha.js"].includes(request.nextUrl.pathname)) return NextResponse.next();
  if ((request.method === "GET" || request.method === "POST") && request.nextUrl.pathname === "/api/reminders/dispatch") {
    return NextResponse.next();
  }
  if (process.env.VERCEL_ENV === "preview" && request.nextUrl.pathname === "/start-preview") {
    return NextResponse.next();
  }
  return updateSession(request);
}

export const config = {
  // Exact public installation/help assets only; protected work routes remain matched.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|install$|install/$|support/?$|privacy/?$|contact/?$|manifest\\.webmanifest$|axia-sw\\.js$|axia-release\\.json$|product/axia-tour-v3\\.(?:mp4|webm)$|offline\\.html$|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
