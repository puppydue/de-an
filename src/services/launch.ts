/** Mở chợ: điều phối làm đủ các bước thiết lập rồi bật một lần. Từ đó máy tự mở đợt, nhận tiền, khóa, chia, giao, trả tiền. */
import type { Database, Reader } from "@/data/db";
import type { User } from "@/data/types";
import { readySteps, type ReadyStep } from "@/domain/tu-chay";
import { fail, requireRole } from "./core";
import { getAha } from "./ahamove";
import { JOBS } from "./jobs";
import { getPayos } from "./payos";
import { getSecrets, getSettings, harvestDays, patchSettings } from "./settings";

export async function readiness(db: Database): Promise<ReadyStep[]> {
  const aha = !!(await getAha(db)), sk = (await getSecrets(db)).sepay, sepay = !!sk && !sk.error, payOut = db.mode === "demo" || !!(await getPayos(db)), now = (await db.now()).getTime();
  return db.system(async (r: Reader) => {
    const s = await getSettings(r), coops = await r.list("cooperatives", { active: true }), on = new Set(coops.map((c) => c.id));
    return readySteps({ crops: (await r.list("crops", { active: true })).filter((c) => c.price_per_kg > 0).length, coops: coops.length, plots: (await r.list("plots")).filter((p) => on.has(p.cooperative_id)).length, hub: !!s.ship.hub.address, bank: !!s.bank, bankAuto: sepay || (await r.list("payments", { method: "bank" })).some((p) => now - Date.parse(p.created_at) < 30 * 86400000), payOut: payOut && s.pay.auto, coopBanks: (await r.list("coop_banks")).filter((b) => on.has(b.id)).length, couriers: (await r.list("couriers", { active: true })).length, ahamove: aha });
  });
}
export async function openMarket(db: Database, user: User, on: boolean): Promise<string> {
  requireRole(user, "coordinator"); const s = await db.system(getSettings);
  if (!on) { await patchSettings(db, user, { autoRound: { ...s.autoRound, on: false } }, "Tạm dừng: không tự mở đợt mới. Đợt đang chạy vẫn đi tiếp"); return "Đã tạm dừng. Đợt đang chạy vẫn đi tới lúc giao xong."; }
  const miss = (await readiness(db)).filter((x) => x.must && !x.ok && !(db.mode === "demo" && x.key === "bank"));
  if (miss.length) fail(`Còn thiếu: ${miss.map((x) => x.title.toLowerCase()).join(", ")}.`);
  await patchSettings(db, user, { autoRound: { ...s.autoRound, harvestWeekdays: harvestDays(s.autoRound), on: true }, autoDeliver: true }, "Mở chợ: máy tự mở đợt, khóa, chia đơn, giao và trả tiền");
  const { opened } = await JOBS["mo-dot"](db);
  return opened.length ? `Chợ đã mở. Máy vừa mở ${opened.length} đợt.` : "Chợ đã mở. Máy tự mở đợt theo lịch.";
}
