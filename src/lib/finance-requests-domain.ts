import { isUuid } from "@/lib/api/validation";

export const financeRequestTypes = {
  fee_payment: "دفعة أتعاب مستلمة",
  court_fee: "رسوم قضائية مسددة",
  expert_deposit: "أمانة خبير مسددة",
  administrative_expense: "مصروفات إدارية مسددة",
} as const;

export type FinanceRequestType = keyof typeof financeRequestTypes;
export function canReviewFinance(role: string) { return role === "owner" || role === "admin"; }
export function canRequestFinance(role: string) { return role === "lawyer" || role === "staff"; }
function optional(value: unknown, max: number): string | null | undefined {
  if (value == null || value === "") return null;
  return typeof value === "string" && value.trim().length <= max ? value.trim() || null : undefined;
}

export function parseFinanceRequest(body: Record<string, unknown>) {
  if (Object.keys(body).some(key => !["id","matterId","recordType","amount","receiptNumber","notes"].includes(key))) return null;
  const {id,matterId,recordType,amount} = body;
  const receiptNumber = optional(body.receiptNumber,200), notes=optional(body.notes,1000);
  if (!isUuid(id) || !isUuid(matterId) || typeof recordType !== "string" ||
    !Object.hasOwn(financeRequestTypes,recordType) || typeof amount !== "string" ||
    !/^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/.test(amount) || Number(amount) <= 0 ||
    receiptNumber === undefined || notes === undefined) return null;
  return {id,matterId,recordType:recordType as FinanceRequestType,amount:Number(amount),receiptNumber,notes};
}

export function parseFinanceReview(body: Record<string, unknown>) {
  if (Object.keys(body).some(key => !["id","decision","note"].includes(key))) return null;
  const {id,decision}=body;
  const note=optional(body.note,500);
  if (!isUuid(id) || (decision!=="approved" && decision!=="rejected") || note===undefined ||
    (decision==="rejected" && !note)) return null;
  return {id,decision,note};
}
