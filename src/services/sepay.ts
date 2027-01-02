/**
 * Tự hỏi SePay xem có tiền vào không, mỗi phút một lần. Không cần webhook, nên web chạy trên máy mình vẫn nhận ra tiền.
 * Viết theo developer.sepay.vn (API v2, đọc ngày 02/01/2027). Khóa chỉ dùng để đọc giao dịch, không chuyển tiền đi được.
 */
import type { Database } from "@/data/db";
import type { User } from "@/data/types";
import { gioNgay } from "@/domain/dates";
import { audit, fail, notify, requireRole } from "./core";
import { receiveBank, type BankEvent } from "./payments";
import { getSecrets, patchSettings, saveSecrets, type SepayKey } from "./settings";

const HOST = { that: "https://userapi.sepay.vn", thu: "https://userapi-sandbox.sepay.vn" }, HAI_NGAY = 2 * 86400000, TOI_DA_TRANG = 5;
const gioVn = (t: number) => new Date(t + 7 * 3600000).toISOString().slice(0, 19).replace("T", " ");
export class SepayError extends Error {}

async function goi(k: Pick<SepayKey, "token" | "env">, query: Record<string, string>) {
  const url = `${process.env.SEPAY_DIA_CHI ?? HOST[k.env]}/v2/transactions?${new URLSearchParams(query)}`; let r: Response;
  try { r = await fetch(url, { headers: { Authorization: `Bearer ${k.token}`, Accept: "application/json" }, redirect: "error", signal: AbortSignal.timeout(15000) }); } catch { throw new SepayError("Không nối được tới SePay. Kiểm tra mạng của máy chạy web."); }
  if (r.status === 401) throw new SepayError("SePay không nhận khóa này. Hãy chép lại khóa, và chọn đúng bản thật hay bản thử.");
  if (r.status === 403) throw new SepayError("SePay chặn máy này. Vào API Access, sửa khóa, chọn Mọi IP.");
  if (r.status === 429) throw new SepayError("Hỏi SePay hơi dày, phút sau máy hỏi lại.");
  if (!r.ok) throw new SepayError(`SePay báo lỗi ${r.status}.`);
  const x = (await r.json().catch(() => null)) as { data?: unknown; meta?: { pagination?: { has_more?: boolean; total?: number } } } | null;
  if (!x || !Array.isArray(x.data)) throw new SepayError("SePay trả lời khác tài liệu, máy không đọc được.");
  return { rows: x.data as Record<string, unknown>[], more: !!x.meta?.pagination?.has_more, total: x.meta?.pagination?.total ?? x.data.length };
}
/** Một dòng giao dịch của SePay. Tiền ra, số tiền lạ thì bỏ. */
export function docGiaoDich(x: Record<string, unknown>): BankEvent | null {
  const amount = Number(x.amount_in), id = typeof x.id === "string" ? x.id : "";
  if (!id || x.transfer_type === "out" || !Number.isInteger(amount) || amount <= 0 || amount > 1e9) return null;
  return { ref: `sepay2:${id.slice(0, 80)}`, amount, memo: String(x.transaction_content ?? "").slice(0, 300), code: typeof x.reference_number === "string" && x.reference_number ? x.reference_number.slice(0, 80) : null };
}
/** Chỉ đọc từ lúc nối trở đi, nên giao dịch riêng trước đó không bao giờ vào chợ. Đọc lùi hai ngày để bù lúc tắt máy. */
export async function sepayJob(db: Database): Promise<{ read: number; matched: number; error?: string }> {
  const k = (await getSecrets(db)).sepay, out: { read: number; matched: number; error?: string } = { read: 0, matched: 0 };
  if (!k || db.mode === "demo") return out;
  const now = await db.now(), from = Math.max(Date.parse(k.since), now.getTime() - HAI_NGAY);
  try {
    const ds: BankEvent[] = [];
    for (let page = 1; page <= TOI_DA_TRANG; page++) { const { rows, more } = await goi(k, { transfer_type: "in", transaction_date_from: gioVn(from), transaction_date_sort: "asc", per_page: "100", page: String(page) }); ds.push(...rows.flatMap((x) => docGiaoDich(x) ?? [])); if (!more) break; }
    // Khoản đã ghi thì bỏ qua trước, khỏi mở giao dịch ghi cho từng dòng mỗi phút.
    const co = new Set((await db.system((r) => r.list("payments", { bank_ref: ds.map((e) => e.ref) }))).map((p) => p.bank_ref));
    for (const e of ds.filter((x) => !co.has(x.ref))) { out.read++; if ((await receiveBank(db, e)) === "matched") out.matched++; }
    if (k.error || !k.ok) await saveSecrets(db, (s) => (s.sepay ? { sepay: { ...s.sepay, error: null, ok: now.toISOString() } } : {}));
  } catch (e) {
    if (!(e instanceof SepayError)) throw e; out.error = e.message;
    if (k.error !== e.message) { await saveSecrets(db, (s) => (s.sepay ? { sepay: { ...s.sepay, error: e.message } } : {})); if (!/hơi dày/.test(e.message)) await db.write((w) => notify(w, now, { for_role: "coordinator", kind: "sepay_error", ref: `${now.toISOString().slice(0, 13)}`, title: "Chưa đọc được tiền vào từ SePay", body: e.message, link: "/dieu-phoi/quan-ly/ket-noi#sepay" })); }
  }
  return out;
}
/** Lưu khóa rồi thử ngay, sai thì không lưu. */
export async function saveSepay(db: Database, user: User, i: { token: string; env: string; rieng: boolean }): Promise<string> {
  requireRole(user, "coordinator"); const now = await db.now(), old = (await getSecrets(db)).sepay, token = i.token.replace(/\s/g, "") || old?.token || fail("Hãy dán khóa API của SePay."), env = i.env === "thu" ? "thu" as const : "that" as const;
  if (!/^[\x21-\x7e]{16,400}$/.test(token)) fail("Khóa chưa đủ. Hãy bấm nút chép ở trang API Access của SePay.");
  if (db.mode === "demo") fail("Bản xem thử không nối ngân hàng thật. Hãy mở bản thật bằng CHAY_THAT.bat.");
  let n = 0; try { n = (await goi({ token, env }, { transfer_type: "in", per_page: "1" })).total; } catch (e) { if (e instanceof SepayError) fail(e.message); throw e; }
  await saveSecrets(db, () => ({ sepay: { token, env, since: old?.token === token && old.env === env ? old.since : now.toISOString(), ok: now.toISOString(), error: null } }));
  await patchSettings(db, user, { bankPrivate: i.rieng }, i.rieng ? "Bỏ qua khoản tiền không giống đơn nào" : "Ghi cả khoản tiền chưa rõ của đơn nào");
  await db.write((w) => audit(w, now, user, { entity: "settings", entity_id: "sepay", action: "Nối SePay", reason: env === "thu" ? "Bản thử của SePay" : "Máy tự hỏi tiền vào mỗi phút" }));
  return `Nối được. SePay đang có ${n.toLocaleString("vi-VN")} giao dịch tiền vào; chợ chỉ đọc các khoản từ ${gioNgay(now.toISOString())} trở đi.`;
}
export async function dropSepay(db: Database, user: User) { requireRole(user, "coordinator"); const now = await db.now(); await saveSecrets(db, () => ({ sepay: null })); await db.write((w) => audit(w, now, user, { entity: "settings", entity_id: "sepay", action: "Bỏ khóa SePay", reason: "Máy không tự hỏi tiền vào nữa" })); }
/** Hỏi ngay, không đợi tới phút sau. */
export async function askSepay(db: Database, user: User): Promise<string> { requireRole(user, "coordinator"); if (!(await getSecrets(db)).sepay) fail("Chưa nối SePay."); const r = await sepayJob(db); if (r.error) fail(r.error); return r.read ? `Có ${r.read} khoản mới, ${r.matched} khoản đã vào đơn.` : "Chưa có khoản mới nào."; }
