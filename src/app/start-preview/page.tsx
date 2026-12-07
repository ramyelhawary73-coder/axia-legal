import { notFound } from "next/navigation";
import Loading from "../loading";

export const dynamic = "force-dynamic";

export default function StartPreview() {
  if (process.env.VERCEL_ENV !== "preview") notFound();
  return <Loading />;
}
