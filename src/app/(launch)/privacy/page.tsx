import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "الخصوصية | AXIA Legal",
  robots: { index: false, follow: false },
};

export default function PrivacyPage() {
  return (
    <>
      <h1>الخصوصية</h1>
      <section>
        <h2>البيانات التي تدخلها في AXIA</h2>
        <p>يشمل النظام بيانات الحساب والمكتب، وسجلات القضايا والموكلين والمهام التي يُدخلها أعضاء المكتب. تُستخدم هذه البيانات لتشغيل مساحة العمل وإتاحة السجلات للمستخدمين بحسب الصلاحيات المخصصة لهم.</p>
      </section>
      <section>
        <h2>الدعم الفني</h2>
        <p>عند مراسلة الدعم نستقبل عنوان بريدك والمعلومات اللي تكتبها في الرسالة. يرجى الاكتفاء بتفاصيل المشكلة وتجنّب إرفاق ملفات القضايا أو بيانات الموكلين.</p>
      </section>
      <section>
        <h2>الاستفسارات وطلبات الخصوصية</h2>
        <p>راسلنا على <a dir="ltr" href="mailto:privacy@axialegal.app">privacy@axialegal.app</a> للاستفسار عن بياناتك أو لتقديم طلب بخصوصها.</p>
      </section>
    </>
  );
}
