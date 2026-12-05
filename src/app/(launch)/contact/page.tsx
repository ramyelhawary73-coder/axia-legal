import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "تواصل معنا | AXIA Legal" };

export default function ContactPage() {
  return (
    <>
      <h1>تواصل معنا</h1>
      <p>لطلب عرض توضيحي أو الاستفسار عن إتاحة AXIA لمكتبك، راسلنا على <a dir="ltr" href="mailto:hello@axialegal.app">hello@axialegal.app</a>.</p>
      <p>يكفي تذكر اسم المكتب وعدد المستخدمين المتوقع وأهم المهام اللي حابب تديرها في النظام.</p>
      <p>للمساعدة في استخدام حساب موجود، افتح صفحة <Link href="/support">الدعم الفني</Link>.</p>
    </>
  );
}
