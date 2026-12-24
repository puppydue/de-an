/** Cứu rau (mục 4.4). */
import type { Database, Reader, Writer } from "@/data/db";
import type { User } from "@/data/types";
import { ngay, soKg, vnDate } from "@/domain/dates";
import { rescueStage, type RescueStage } from "@/domain/rescue";
import { audit, fail, must, nameMaps, notify, requireOwn, requireRole } from "./core";
import { insertCommitment } from "./farm";
import { leftoversByBatch, loadSupply, type RescueItem } from "./supply";

export type RescueRow = RescueItem & { stage: RescueStage };
export async function rescueList(r: Reader, today: string): Promise<RescueRow[]> {
  return (await leftoversByBatch(r, await loadSupply(r), today)).map((x) => ({ ...x, stage: rescueStage(today, x.harvestOn, x.kg) })).sort((a, b) => a.harvestOn.localeCompare(b.harvestOn) || b.kg - a.kg);
}
/** Các loại rau cần đưa lên đầu phần gợi ý. */
export const boostedCrops = (rows: RescueRow[]) => [...new Set(rows.filter((x) => ["feature", "message", "call"].includes(x.stage)).map((x) => x.batch.crop_id))];

/** Soạn tin (bản nháp) cho nhà đã đồng ý nhận tin và từng mua loại rau đó trong 28 ngày; nhắc HTX gọi quán ăn. */
export async function prepareRescue(w: Writer, now: Date) {
  const today = vnDate(now), rows = await rescueList(w, today), names = await nameMaps(w), since = new Date(now.getTime() - 28 * 86400000).toISOString();
  const orders = (await w.list("preorders")).filter((o) => o.status !== "cancelled" && o.created_at >= since), items = await w.list("preorder_items", { preorder_id: orders.map((o) => o.id) }), homes = await w.list("households", { accepts_messages: true });
  const lockable = new Map((await w.list("sale_rounds", { status: "open" })).filter((x) => x.lock_at > now.toISOString()).map((x) => [x.id, x]));
  let drafts = 0, calls = 0;
  for (const x of rows) {
    const crop = names.crop(x.batch.crop_id), round = x.roundId ? lockable.get(x.roundId) : undefined;
    if ((x.stage === "message" || x.stage === "call") && round) {
      const buyers = new Set(items.filter((i) => i.crop_id === x.batch.crop_id).map((i) => orders.find((o) => o.id === i.preorder_id)!.household_id));
      const already = new Set(orders.filter((o) => o.round_id === round.id && items.some((i) => i.preorder_id === o.id && i.crop_id === x.batch.crop_id)).map((o) => o.household_id));
      for (const h of homes.filter((g) => buyers.has(g.id) && !already.has(g.id)))
        if (await notify(w, now, { household_id: h.id, kind: "rescue", ref: `${round.id}:${x.batch.crop_id}`, status: "draft", link: "/cho", title: `${crop} sắp hái, còn chỗ đặt`, body: `Rau hái ngày ${ngay(round.harvest_on)} tại vườn. Nhà mình đặt thêm một bữa ${crop.toLowerCase()} nhé?` })) drafts++;
    }
    if (x.stage === "call" && await notify(w, now, { cooperative_id: x.batch.cooperative_id, kind: "rescue_call", ref: `${x.batch.id}:${x.harvestOn}`, link: "/htx/cuu-rau", title: `Còn ${soKg(x.kg)} ${crop.toLowerCase()} chưa có người đặt`, body: `Ngày hái ${ngay(x.harvestOn)}. Hãy gọi quán ăn, bếp ăn trong danh bạ.` })) calls++;
  }
  return { drafts, calls };
}
export async function draftNow(db: Database, user: User) {
  requireRole(user, "coordinator");
  const now = await db.now();
  return db.write((w) => prepareRescue(w, now));
}
export async function sendDrafts(db: Database, user: User, ref: string) {
  requireRole(user, "coordinator");
  const now = await db.now();
  return db.write(async (w) => {
    const list = await w.list("notices", { kind: "rescue", ref, status: "draft" });
    let sent = 0;
    for (const n of list) if ((await w.get("households", n.household_id!))?.accepts_messages) { await w.update("notices", n.id, { status: "sent", created_at: now.toISOString() }); sent++; }
    await audit(w, now, user, { entity: "notice", entity_id: ref, action: "Gửi tin cứu rau", reason: `Gửi trong ứng dụng cho ${sent} gia đình đã đồng ý nhận tin` });
    return sent;
  });
}
export const DECISIONS = { wholesale: "Bán sỉ", keep: "Để lại trên luống", donate: "Tặng bếp ăn", self: "HTX tự dùng" } as const;
/** Ngày hái: HTX quyết định phần chưa có người đặt. */
export async function decideLeftover(db: Database, user: User, i: { batchId: string; decision: keyof typeof DECISIONS; kg: number; buyer: string }) {
  requireRole(user, "manager");
  const now = await db.now(), today = vnDate(now);
  if (!(i.decision in DECISIONS)) fail("Lựa chọn chưa đúng.");
  return db.write(async (w) => {
    const b = await must(w.get("crop_batches", i.batchId), "lứa rau");
    requireOwn(user, b);
    if (i.decision !== "keep") return insertCommitment(w, now, user, { batchId: b.id, cropId: b.crop_id, buyer: i.decision === "wholesale" ? i.buyer : `${DECISIONS[i.decision]}${i.buyer.trim() ? `: ${i.buyer.trim()}` : ""}`, kg: i.kg, deliverOn: today });
    await audit(w, now, user, { entity: "crop_batch", entity_id: b.id, cooperative_id: b.cooperative_id, action: "Để lại trên luống", reason: "HTX chưa hái phần chưa có người đặt" });
  });
}
