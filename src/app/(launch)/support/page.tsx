import type { Metadata } from "next";

export const metadata: Metadata = { title: "الدعم الفني | AXIA Legal" };

export default function SupportPage() {
  return (
    <>
      <h1>الدعم الفني</h1>
      <p>لو واجهت مشكلة في الدخول أو استخدام AXIA، ابعت لنا وصف المشكلة على <a dir="ltr" href="mailto:support@axialegal.app">support@axialegal.app</a>.</p>
      <p>اذكر اسم المكتب، والصفحة اللي ظهر فيها العطل، ووقت حدوثه. احذف أي بيانات تخص الموكلين أو القضايا من لقطات الشاشة، وتجنّب إرسال كلمات المرور أو رموز التحقق أو مستندات المكتب بالبريد.</p>
    </>
  );
}
