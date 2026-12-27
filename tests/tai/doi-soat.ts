import type { Database } from "@/data/db";
import { loadSupply } from "@/services/supply";
/** Đếm lại từ sổ: mỗi loại rau trong đợt đang mở đã giữ mấy kg, còn mấy kg, đơn nào thiếu dòng nhật ký. */
export async function doiSoat(db: Database) {
  return db.system(async (r) => {
    const don = await r.list("preorders"), dong = await r.list("preorder_items"), dot = (await r.list("sale_rounds")).filter((x) => x.status === "open"), s = await loadSupply(r), rau = (await r.list("crops")).map((c) => c.id), nk = await r.list("audit_logs");
    const kho = dot.flatMap((d) => rau.map((c) => { const giu = dong.filter((x) => x.crop_id === c && don.some((o) => o.id === x.preorder_id && o.round_id === d.id && o.status !== "cancelled")).reduce((a, x) => a + x.kg, 0); return { dot: d.id, rau: c, giu: Math.round(giu * 10) / 10, con: s.pool(d.id, c).leftKg }; })).filter((x) => x.giu || x.con);
    const theo = new Map<string, string[]>(); for (const x of nk) theo.set(x.entity_id, [...(theo.get(x.entity_id) ?? []), x.action]);
    const thieu = don.filter((o) => o.id.startsWith("DON-") && !o.id.startsWith("DON-0") && o.id !== "DON-GH1").filter((o) => { const v = theo.get(o.id) ?? []; return !v.includes("Đặt trước") || (o.status === "cancelled" && !v.some((a) => /[Hh]ủy/.test(a))); });
    return { kho, don: don.length, huy: don.filter((o) => o.status === "cancelled").length, dong_so: (await r.list("farm_logs")).length, nhat_ky: nk.length, don_thieu_nhat_ky: thieu.length };
  });
}
