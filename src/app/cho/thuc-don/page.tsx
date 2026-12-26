import { ANH } from "@/config/anh";
import { getDb } from "@/data";
import { diffDays } from "@/domain/dates";
import { containsAvoided } from "@/domain/dishes";
import type { MenuWish } from "@/domain/menu";
import { menuBase } from "@/services/menu";
import { requireUser } from "@/services/session";
import { Empty, Title } from "@/ui/shell";
import { ThucDon } from "@/ui/thuc-don";
import { TabThucDon } from "@/ui/thuc-don-tab";
import { hoaDau } from "@/domain/dates";
export const metadata = { title: "Thực đơn cả tuần" };
export default async function Page() {
  const u = await requireUser("household"), db = getDb(), [base, x] = await Promise.all([menuBase(db), db.read(u, async (r) => ({ h: (await r.get("households", u.household_id!))!, crops: await r.list("crops", { active: true }), plan: (await r.list("weekly_plans", { status: "active" }))[0] }))]), h = x.h;
  if (!base || !base.stock.length) return <><Title duoi={<TabThucDon at="tuan" />}>Thực đơn cả tuần</Title><Empty>Chưa có rau nào đang nhận đặt, nên chưa xếp thực đơn được. Mở đợt mới chợ sẽ báo bạn.</Empty></>;
  const dishes = base.dishes.filter((d) => !containsAvoided(d, [], h.avoid)), start: MenuWish = h.menu?.wish ?? { size: h.size, days: h.meals_per_week >= 6 ? [1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5].slice(0, Math.max(3, h.meals_per_week)), tray: "hai", tags: h.tastes, minutes: null, budget: null, avoid: h.avoid, skipCrops: [] };
  // Thực đơn cũ chỉ mở lại khi còn đúng tuần rau đang bán.
  const saved = h.menu?.meals.length && h.menu.meals.some((m) => diffDays(m.date, base.from) >= 0 && diffDays(m.date, base.from) < 7) ? h.menu.meals : null;
  return (
    <><Title duoi={<TabThucDon at="tuan" />} note="Trả lời ba câu. Máy xếp món từ rau chợ đang có thật, rồi tính luôn số rau cho cả tuần.">Thực đơn cả tuần</Title>
      <ThucDon base={{ ...base, dishes: base.dishes }} start={{ ...start, avoid: [...new Set([...start.avoid, ...h.avoid])] }} fixedAvoid={h.avoid} saved={saved} hasPlan={!!x.plan} tags={[...new Set(dishes.flatMap((d) => d.tags))]} crops={x.crops.filter((c) => base.stock.some((s) => s.cropId === c.id)).map((c) => ({ id: c.id, name: hoaDau(c.name), photo: c.photo_id }))} photos={base.dishes.filter((d) => ANH[d.id]).map((d) => d.id)} /></>
  );
}
