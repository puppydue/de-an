/** Nói chuyện với Ahamove (API đối tác, bản 3). Viết theo tài liệu developers.ahamove.com, đọc ngày 26/12/2026. Chưa có khóa thì không gọi gì. */
import type { Database } from "@/data/db";
import { fail } from "./core";
import { getSecrets, saveSecrets, type AhaKey } from "./settings";
const HOST = { thu: "https://partner-apistg.ahamove.com", that: "https://partner-api.ahamove.com" };
export interface AhaPoint { address: string; name: string; mobile: string; lat?: number | null; lng?: number | null; remarks?: string; tracking_number?: string; item_value?: number }
/** Hỏng rõ ràng là Ahamove từ chối; không rõ là mất mạng giữa chừng, có thể chuyến đã được tạo. */
export class AhaError extends Error { constructor(message: string, public unsure = false) { super(message); } }

export async function getAha(db: Database): Promise<AhaKey | null> {
  const e = process.env, s = await getSecrets(db);
  if (e.AHAMOVE_API_KEY && e.AHAMOVE_SO_DIEN_THOAI) return { hookKey: s.aha?.hookKey ?? "", apiKey: e.AHAMOVE_API_KEY, mobile: e.AHAMOVE_SO_DIEN_THOAI, env: e.AHAMOVE_MOI_TRUONG === "that" ? "that" : "thu", token: s.aha?.token, tokenAt: s.aha?.tokenAt };
  return s.aha?.apiKey ? s.aha : null;
}
async function call(k: Pick<AhaKey, "env">, method: string, path: string, body: unknown, token?: string): Promise<unknown> {
  const base = process.env.AHAMOVE_DIA_CHI ?? HOST[k.env]; let res: Response;
  try { res = await fetch(`${base}/v3${path}`, { method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(15000) }); } catch { throw new AhaError("Không nối được tới Ahamove.", true); }
  const text = await res.text(); let x: Record<string, unknown> = {}; try { x = JSON.parse(text); } catch { /* không phải JSON */ }
  if (!res.ok) throw new AhaError(`Ahamove trả lời ${res.status}: ${String(x.description ?? x.message ?? x.title ?? x.code ?? "không rõ lý do").slice(0, 160)}`, res.status >= 500);
  return x;
}
const phone84 = (p: string) => p.replace(/\D/g, "").replace(/^0/, "84");
async function token(db: Database, k: AhaKey, fresh = false): Promise<string> {
  if (!fresh && k.token && k.tokenAt && Date.now() - Date.parse(k.tokenAt) < 12 * 3600_000) return k.token;
  const x = (await call(k, "POST", "/accounts/token", { mobile: phone84(k.mobile), api_key: k.apiKey })) as { token?: string };
  if (!x.token) throw new AhaError("Ahamove không cấp vé đăng nhập.");
  await saveSecrets(db, (s) => (s.aha ? { aha: { ...s.aha, token: x.token, tokenAt: new Date().toISOString() } } : {}));
  return x.token;
}
async function authed(db: Database, k: AhaKey, method: string, path: string, body: unknown) {
  try { return await call(k, method, path, body, await token(db, k)); } catch (e) { if (!(e instanceof AhaError) || !/ 401:/.test(e.message)) throw e; return call(k, method, path, body, await token(db, k, true)); }
}
const point = (p: AhaPoint) => ({ address: p.address, name: p.name, mobile: phone84(p.mobile), ...(p.lat && p.lng ? { lat: p.lat, lng: p.lng } : {}), ...(p.remarks ? { remarks: p.remarks } : {}), ...(p.tracking_number ? { tracking_number: p.tracking_number } : {}), ...(p.item_value ? { item_value: p.item_value } : {}) });
/** Hỏi giá, không tạo chuyến. */
export async function ahaEstimate(db: Database, k: AhaKey, path: AhaPoint[]): Promise<{ fee: number; km: number }> {
  const x = await authed(db, k, "POST", "/orders/estimates", { order_time: 0, path: path.map(point), group_services: [{ _id: "BIKE", group_requests: [] }], payment_method: "BALANCE" }), d = (Array.isArray(x) ? (x[0] as { data?: Record<string, number> })?.data : null) ?? fail("Ahamove chưa báo giá được cho tuyến này.");
  return { fee: Math.round(d.total_price ?? d.total_fee ?? 0), km: d.distance ?? 0 };
}
export async function ahaCreate(db: Database, k: AhaKey, path: AhaPoint[], items: { _id: string; num: number; name: string; price: number }[], note: string): Promise<{ ref: string; link: string | null; fee: number | null }> {
  const x = (await authed(db, k, "POST", "/orders", { order_time: 0, path: path.map(point), group_service_id: "BIKE", group_requests: [], payment_method: "BALANCE", remarks: note.slice(0, 300), items })) as { order_id?: string; shared_link?: string; order?: { total_price?: number } };
  if (!x.order_id) throw new AhaError("Ahamove không trả mã chuyến.", true);
  return { ref: x.order_id, link: x.shared_link ?? null, fee: x.order?.total_price ?? null };
}
/** Hỏi chuyến đang ở bước nào. Nhờ vậy không cần khai webhook. */
export const ahaDetail = (db: Database, k: AhaKey, ref: string) => authed(db, k, "GET", `/orders/${encodeURIComponent(ref)}`, undefined);
export const ahaCancel = (db: Database, k: AhaKey, ref: string, why: string) => authed(db, k, "DELETE", `/orders/${encodeURIComponent(ref)}`, { comment: why.slice(0, 200) });
