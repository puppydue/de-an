/** Quyền của khách với dữ liệu của mình: tải về, xóa tài khoản. */
import type { Database } from "@/data/db";
import type { User } from "@/data/types";
import { verifyOwn } from "./accounts";
import { audit, fail, requireRole, SYSTEM } from "./core";

export async function exportMine(db: Database, user: User) {
  requireRole(user, "household");
  return db.read(user, async (r) => {
    const orders = await r.list("preorders");
    return { luc_tai: (await db.now()).toISOString(), nha_minh: await r.get("households", user.household_id!), don: orders.map(({ receipt_token: _, ...o }) => o), dong_rau: await r.list("preorder_items"), goi_tuan: await r.list("weekly_plans"), danh_gia: await r.list("reviews"), gop_y: await r.list("complaints"), cau_hoi: await r.list("questions"), thong_bao: await r.list("notices"), email: (await r.list("emails")).map(({ content: _, ...e }) => e) };
  });
}
/** Xóa thông tin nhận ra được người. Số kg, số tiền của đơn cũ giữ lại (không còn tên) để sổ sách HTX vẫn khớp. */
export async function eraseMine(db: Database, user: User, password: string) {
  requireRole(user, "household");
  if (db.mode === "demo") fail("Bản xem thử không có tài khoản thật để xóa.");
  await verifyOwn(db, user, password);
  const id = user.household_id!, now = await db.now();
  await db.write(async (w) => {
    const orders = await w.list("preorders", { household_id: id });
    if (orders.some((o) => !["delivered", "cancelled"].includes(o.status))) fail("Bạn còn đơn chưa xong. Hãy hủy hoặc nhận rau trước.");
    if (orders.some((o) => o.refund_due > 0)) fail("Chợ còn nợ bạn tiền hoàn. Hãy nhận tiền trước khi xóa.");
    await w.update("households", id, { name: "Khách đã xóa", tastes: [], avoid: [], accepts_messages: false, phone: null, address: null, delivery_note: null, refund_account: null, refund_bank: null, email: null, email_verified_at: null, email_marketing: false, email_consent_at: null, favorites: [], addresses: [], gate_photo: null, menu: null });
    for (const e of await w.list("emails", { household_id: id })) await w.remove("emails", e.id);
    for (const o of orders) {
      await w.update("preorders", o.id, { ship_name: null, ship_phone: null, ship_address: null, ship_note: null });
      for (const p of await w.list("payments", { preorder_id: o.id })) await w.update("payments", p.id, { memo: "(đã xóa)" });
    }
    for (const p of await w.list("weekly_plans", { household_id: id, status: "active" })) await w.update("weekly_plans", p.id, { status: "stopped" });
    for (const x of await w.list("reviews", { household_id: id })) { await w.update("reviews", x.id, { comment: "", photo_id: null }); if (x.photo_id) await w.remove("photos", x.photo_id); }
    for (const p of await w.list("photos", { kind: "gate", ref: id })) await w.remove("photos", p.id);
    for (const q of await w.list("questions", { household_id: id })) await w.update("questions", q.id, { body: "(đã xóa)", status: "hidden" });
    for (const c of await w.list("complaints", { household_id: id })) { await w.update("complaints", c.id, { message: "(đã xóa)", photo_id: null }); if (c.photo_id) await w.remove("photos", c.photo_id); }
    for (const n of await w.list("notices", { household_id: id })) await w.remove("notices", n.id);
    for (const n of await w.list("notices", { kind: "forgot" })) if (n.ref.startsWith(user.id)) await w.remove("notices", n.id);
    for (const t of ["sessions", "push_subscriptions", "ai_usage"] as const) for (const x of await w.list(t, { user_id: user.id })) await w.remove(t, x.id);
    await w.remove("accounts", user.id);
    await w.update("users", user.id, { name: "Khách đã xóa", active: false, auth_user_id: null });
    await audit(w, now, SYSTEM, { entity: "user", entity_id: user.id, action: "Xóa tài khoản", reason: "Khách tự yêu cầu" });
  });
}
