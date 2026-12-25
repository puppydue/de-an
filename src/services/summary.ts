/** Bản tóm tắt đầu tuần: tuần qua bán được bao nhiêu, còn gì sắp hái chưa có người đặt. */
import type { Database } from "@/data/db";
import { addDays, grams, kgOf, mondayOf, ngay, soKg, tien, vnDate } from "@/domain/dates";
import { notify } from "./core";
import { rescueList } from "./rescue";

export async function weeklySummary(db: Database) {
  const now = await db.now(), today = vnDate(now), to = addDays(mondayOf(today), -1), from = addDays(to, -6);
  return db.write(async (w) => {
    const orders = (await w.list("preorders", { status: "delivered" })).filter((o) => o.delivered_at && vnDate(o.delivered_at) >= from && vnDate(o.delivered_at) <= to), ids = new Set(orders.map((o) => o.id)), items = new Map((await w.list("preorder_items", { preorder_id: [...ids] })).map((i) => [i.id, i]));
    const allocs = (await w.list("allocations", { status: "active" })).filter((a) => ids.has(a.preorder_id)), waiting = (await rescueList(w, today)).filter((x) => x.harvestOn <= addDays(today, 7)), reviews = (await w.list("reviews")).filter((r) => ids.has(r.preorder_id));
    const kg = (xs: { kg: number }[]) => kgOf(xs.reduce((s, x) => s + grams(x.kg), 0)), week = `Tuần ${ngay(from)} tới ${ngay(to)}`;
    let sent = 0;
    for (const c of await w.list("cooperatives", { active: true })) {
      const mine = allocs.filter((a) => a.cooperative_id === c.id).map((a) => ({ kg: a.actual_kg ?? a.kg, price: items.get(a.preorder_item_id)?.price_per_kg ?? 0 })), left = kg(waiting.filter((x) => x.batch.cooperative_id === c.id));
      if (await notify(w, now, { cooperative_id: c.id, kind: "week", ref: from, title: `${week}: bán ${soKg(kg(mine))} qua chợ`, body: `Tiền rau ${tien(mine.reduce((s, x) => s + x.kg * x.price, 0))}. ${left ? `Bảy ngày tới còn ${soKg(left)} chưa có người đặt.` : "Bảy ngày tới chưa thấy rau dư."}`, link: left ? "/htx/cuu-rau" : "/htx/so-lieu" })) sent++;
    }
    const stars = reviews.length ? `, ${reviews.length} đánh giá, trung bình ${(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} trên 5` : "";
    if (await notify(w, now, { for_role: "coordinator", kind: "week", ref: from, title: `${week}: giao ${orders.length} đơn, ${soKg(kg(allocs.map((a) => ({ kg: a.actual_kg ?? a.kg }))))}`, body: `${new Set(orders.map((o) => o.household_id)).size} nhà nhận rau${stars}. Bảy ngày tới còn ${soKg(kg(waiting))} chưa có người đặt.`, link: "/dieu-phoi/so-lieu" })) sent++;
    return { sent, from, to };
  });
}
