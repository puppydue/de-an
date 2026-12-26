/** Các kết nối ra ngoài điền ngay trên web: khóa AI, và địa chỉ nhận tin (n8n, Zapier, Zalo…). Khóa nằm ở bảng chỉ máy chủ đọc. */
import { createHmac, randomBytes } from "node:crypto";
import { datKhoaAi } from "@/ai";
import type { Database } from "@/data/db";
import type { Notice, User } from "@/data/types";
import { audit, fail, requireRole } from "./core";
import { getSecrets, saveSecrets, type Hook } from "./settings";

/** Nạp khóa AI đã lưu vào bộ nhớ. Gọi lúc web khởi động, mỗi phút một lần, và sau khi lưu. */
export async function napKhoaAi(db: Database) { const { ai } = await getSecrets(db); datKhoaAi(ai?.key ? { key: ai.key, model: ai.model } : null); }
export async function saveAi(db: Database, user: User, i: { key: string; model: string }) {
  requireRole(user, "coordinator"); const now = await db.now(), key = i.key.trim(), model = i.model.trim(), old = (await getSecrets(db)).ai;
  if (key && !/^sk-ant-[\w-]{20,300}$/.test(key)) fail("Khóa của Anthropic bắt đầu bằng sk-ant-. Hãy chép lại cho đủ.");
  if (!key && !old?.key) fail("Hãy dán khóa.");
  if (model && !/^claude-[a-z0-9.-]{3,60}$/.test(model)) fail("Tên mô hình chưa đúng, ví dụ claude-opus-5-6.");
  await saveSecrets(db, (s) => ({ ai: { key: key || s.ai!.key, model } })); await napKhoaAi(db);
  await db.write((w) => audit(w, now, user, { entity: "settings", entity_id: "ai", action: "Lưu khóa AI", reason: "Điền trong trang Kết nối" }));
}
export async function dropAi(db: Database, user: User) { requireRole(user, "coordinator"); const now = await db.now(); await saveSecrets(db, () => ({ ai: null })); await napKhoaAi(db); await db.write((w) => audit(w, now, user, { entity: "settings", entity_id: "ai", action: "Bỏ khóa AI", reason: "Quay về luật và mô hình tự huấn luyện" })); }

const okUrl = (u: string) => { try { const x = new URL(u); return x.protocol === "https:" || (x.protocol === "http:" && ["localhost", "127.0.0.1", "n8n"].includes(x.hostname)); } catch { return false; } };
export async function saveHook(db: Database, user: User, i: { url: string; phone: boolean }) {
  requireRole(user, "coordinator"); const now = await db.now(), url = i.url.trim().slice(0, 400);
  if (url && !okUrl(url)) fail("Địa chỉ phải bắt đầu bằng https://. n8n chạy trên cùng máy thì dùng http://localhost:5678/…");
  await saveSecrets(db, (s) => ({ hook: url ? { url, phone: i.phone, secret: s.hook?.secret ?? randomBytes(24).toString("hex") } : null }));
  await db.write((w) => audit(w, now, user, { entity: "settings", entity_id: "noi-tin", action: url ? "Lưu địa chỉ nhận tin" : "Bỏ địa chỉ nhận tin", reason: url ? `${new URL(url).host}, ${i.phone ? "có" : "không"} kèm số điện thoại` : "Để trống" }));
}
async function post(h: Hook, body: unknown) {
  const text = JSON.stringify(body), r = await fetch(h.url, { method: "POST", redirect: "error", headers: { "Content-Type": "application/json", "X-Rau-Ni-Chu-Ky": createHmac("sha256", h.secret).update(text).digest("hex") }, body: text, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`Nơi nhận trả lời ${r.status}`);
}
/** Chép tin mới sang địa chỉ đã điền. Hỏng thì chỉ ghi lại, không chặn việc khác. */
export async function hookOut(db: Database, list: Notice[]): Promise<number> {
  const h = (await getSecrets(db)).hook; if (!h || !list.length) return 0;
  const who = await db.system(async (r) => ({ homes: new Map((await r.list("households", { id: list.flatMap((n) => n.household_id ?? []) })).map((x) => [x.id, x])), farmers: new Map((await r.list("farmers", { id: list.flatMap((n) => n.farmer_id ?? []) })).map((x) => [x.id, x])), coops: new Map((await r.list("cooperatives", { id: list.flatMap((n) => n.cooperative_id ?? []) })).map((x) => [x.id, x])) })); let sent = 0;
  for (const n of list.slice(0, 50)) { const p = n.household_id ? who.homes.get(n.household_id) : n.farmer_id ? who.farmers.get(n.farmer_id) : n.cooperative_id ? who.coops.get(n.cooperative_id) : null; try { await post(h, { ma: n.id, viec: n.kind, tieu_de: n.title, noi_dung: n.body, duong_dan: n.link, moi_mua: n.marketing, nguoi_nhan: { vai: n.household_id ? "gia_dinh" : n.farmer_id ? "nong_ho" : n.cooperative_id ? "htx" : "dieu_phoi", ...(h.phone && p ? { dien_thoai: p.phone } : {}) } }); sent++; } catch (e) { console.warn("[NỐI TIN] không gửi được:", (e as Error).message); if (!sent) break; } }
  return sent;
}
export async function testHook(db: Database, user: User) { requireRole(user, "coordinator"); const h = (await getSecrets(db)).hook ?? fail("Chưa có địa chỉ nhận tin."); try { await post(h, { ma: "THU", viec: "thu", tieu_de: "Tin thử từ Rau Ni", noi_dung: "Nhận được tin này là đã nối xong.", duong_dan: "/", moi_mua: false, nguoi_nhan: { vai: "dieu_phoi" } }); } catch (e) { fail(`Chưa gửi được: ${(e as Error).message}.`); } }
