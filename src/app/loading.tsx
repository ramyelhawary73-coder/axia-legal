import Image from "next/image";

export default function Loading() {
  return (
    <div className="grid min-h-full place-items-center bg-[#0b0c10] px-6 py-10 text-center">
      <div role="status" className="flex flex-col items-center gap-4">
        <Image src="/pwa/apple-touch-icon.png" alt="" width={84} height={84} loading="eager"
          className="rounded-[22px]" />
        <p className="text-2xl font-semibold tracking-tight text-[#f6e9c5]" dir="ltr">
          AXIA Legal
        </p>
        <p className="text-sm text-[#c6bcaa]">جارٍ التحميل</p>
      </div>
    </div>
  );
}
