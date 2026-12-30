import type { ReactNode } from "react";
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="ar" dir="rtl"><body style={{ margin: 0 }}>{children}</body></html>;
}
