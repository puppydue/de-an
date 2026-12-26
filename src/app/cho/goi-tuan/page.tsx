import { stopPlan } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { soKg } from "@/domain/dates";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { PlanForm } from "@/ui/plan-form";
import { LuoiSo } from "@/ui/o-so";
import { Title } from "@/ui/shell";
import { TabThucDon } from "@/ui/thuc-don-tab";
export const metadata = { title: "Gói tuần" };
export default async function Page() {
  const u = await requireUser("household"), x = await getDb().read(u, async (r) => ({ plan: (await r.list("weekly_plans", { status: "active" }))[0], crops: await r.list("crops") })), p = x.plan;
  return <><Title duoi={<TabThucDon at="giu" />} note="Chọn một lần. Mỗi khi mở đợt mới, chợ tự giữ rau cho nhà mình; bạn xem lại rồi chuyển tiền. HTX nhờ vậy biết trước nên gieo bao nhiêu.">Rau giữ mỗi tuần</Title>{p && <section className="the-so mb-8"><h2 className="mb-3">Đang giữ mỗi tuần</h2><LuoiSo className="mb-4" so={p.items.map((i) => [x.crops.find((c) => c.id === i.crop_id)!.name, soKg(i.kg), "la"])} /><ActionForm action={stopPlan} hidden={{ id: p.id }} confirm="Dừng gói tuần? Đơn đã đặt vẫn giữ."><Submit className="nut nut-ot">Dừng gói</Submit></ActionForm></section>}<h2 className="mb-3">{p ? "Đổi số rau" : "Chọn rau cho mỗi tuần"}</h2><PlanForm key={p?.id} crops={x.crops.map((c) => ({ id: c.id, name: c.name, price: c.price_per_kg }))} init={Object.fromEntries((p?.items ?? []).map((i) => [i.crop_id, i.kg]))} /></>;
}
