/** Nói chuyện với payOS để chuyển tiền đi (chi hộ). Cách ký và khuôn dữ liệu lấy từ thư viện chính thức @payos/node 2.1.0, đọc ngày 02/01/2027. Chưa có khóa thì không gọi gì. */
import { createHmac } from "node:crypto";
import type { Database } from "@/data/db";
import { getSecrets } from "./settings";

export interface PayosKey { clientId: string; apiKey: string; checksum: string }
/** unsure: mất mạng giữa chừng hoặc máy chủ bên kia lỗi, có thể lệnh đã được nhận. Gửi lại đúng mã cũ thì payOS không tạo lệnh thứ hai. */
export class PayosError extends Error { constructor(message: string, public unsure = false) { super(message); } }
export async function getPayos(db: Database): Promise<PayosKey | null> {
  const e = process.env; if (e.PAYOS_CLIENT_ID && e.PAYOS_API_KEY && e.PAYOS_CHECKSUM_KEY) return { clientId: e.PAYOS_CLIENT_ID, apiKey: e.PAYOS_API_KEY, checksum: e.PAYOS_CHECKSUM_KEY };
  return (await getSecrets(db)).payos ?? null;
}
/** Xếp khóa theo chữ cái, mã hóa kiểu đường dẫn, nối bằng &, rồi ký HMAC-SHA256. */
export function signPayos(key: string, body: Record<string, unknown>): string {
  const text = Object.keys(body).sort().map((k) => { const v = body[k], s = v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v); return `${encodeURIComponent(k)}=${encodeURIComponent(s)}`; }).join("&");
  return createHmac("sha256", key).update(text).digest("hex");
}
async function call<T>(k: PayosKey, method: "GET" | "POST", path: string, body?: Record<string, unknown>, once?: string): Promise<T> {
  let res: Response;
  try { res = await fetch(`${process.env.PAYOS_DIA_CHI ?? "https://api-merchant.payos.vn"}${path}`, { method, redirect: "error", headers: { "Content-Type": "application/json", "x-client-id": k.clientId, "x-api-key": k.apiKey, ...(body ? { "x-signature": signPayos(k.checksum, body) } : {}), ...(once ? { "x-idempotency-key": once } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) }); } catch { throw new PayosError("Không nối được tới payOS.", true); }
  const x = (await res.json().catch(() => null)) as { code?: string; desc?: string; data?: T } | null;
  if (!res.ok) throw new PayosError(`payOS trả lời ${res.status}${x?.desc ? `: ${x.desc.slice(0, 160)}` : ""}`, res.status >= 500 || res.status === 429);
  if (!x || x.code !== "00" || !x.data) throw new PayosError(`payOS báo: ${(x?.desc ?? "không rõ lý do").slice(0, 160)}`, !x);
  return x.data;
}
export type PayState = "going" | "done" | "failed";
interface Payout { id: string; approvalState: string; transactions: { state: string; errorMessage: string | null }[] }
/** Gộp trạng thái của payOS thành ba loại. */
export function readPayout(p: Payout): { id: string; state: PayState; error: string | null } {
  const t = p.transactions?.[0], bad = ["FAILED", "CANCELLED", "REVERSED"], state: PayState = t?.state === "SUCCEEDED" ? "done" : bad.includes(t?.state ?? "") || ["REJECTED", "CANCELLED", "FAILED"].includes(p.approvalState) ? "failed" : "going";
  return { id: p.id, state, error: state === "failed" ? t?.errorMessage ?? `payOS báo ${t?.state ?? p.approvalState}` : null };
}
export const sendPayout = async (k: PayosKey, i: { ref: string; amount: number; memo: string; bin: string; account: string }) =>
  readPayout(await call<Payout>(k, "POST", "/v1/payouts", { referenceId: i.ref, amount: i.amount, description: i.memo, toBin: i.bin, toAccountNumber: i.account, category: ["rau"] }, i.ref));
export const seePayout = async (k: PayosKey, id: string) => readPayout(await call<Payout>(k, "GET", `/v1/payouts/${encodeURIComponent(id)}`));
export const payosBalance = (k: PayosKey) => call<{ accountNumber: string; accountName: string; balance: string }>(k, "GET", "/v1/payouts-account/balance");
