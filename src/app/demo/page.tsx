import type { Metadata } from "next";
import SalesDemo from "@/components/demo/sales-demo";

export const metadata: Metadata = {
  title: "جولة مكتب AXIA التجريبي | AXIA Legal",
  description: "عرض اصطناعي معزول من بيانات المكاتب الحقيقية.",
  robots: { index: false, follow: false },
};
export default function DemoPage() {
  return <SalesDemo />;
}
