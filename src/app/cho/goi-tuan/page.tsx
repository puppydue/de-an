import { stopPlan } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { soKg } from "@/domain/dates";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { PlanForm } from "@/ui/plan-form";
import { Title } from "@/ui/shell";
export const metadata = { title: "Gói tuần" };
export default async function Page() {
  const u = await requireUser("household"), x = await getDb().read(u, async (r) => ({ plan: (await r.list("weekly_plans", { status: "active" }))[0], crops: await r.list("crops") })), p = x.plan;
  return <><Title note="Chọn một lần. Mỗi khi mở đợt mới, chợ tự giữ rau cho nhà mình; bạn xem lại rồi chuyển tiền. HTX nhờ vậy biết trước nên gieo bao nhiêu.">Gói tuần</Title>{p && <section className="mb-5 rounded-2xl bg-non p-4"><h2>Đang có gói</h2><p className="mb-3">{p.items.map((i) => `${soKg(i.kg)} ${x.crops.find((c) => c.id === i.crop_id)!.name.toLowerCase()}`).join(", ")} mỗi tuần</p><ActionForm action={stopPlan} hidden={{ id: p.id }} confirm="Dừng gói tuần? Đơn đã đặt vẫn giữ."><Submit className="nut nut-ot">Dừng gói</Submit></ActionForm></section>}<h2 className="mb-2">{p ? "Đổi gói" : "Đặt gói mới"}</h2><PlanForm key={p?.id} crops={x.crops.map((c) => ({ id: c.id, name: c.name, price: c.price_per_kg }))} init={Object.fromEntries((p?.items ?? []).map((i) => [i.crop_id, i.kg]))} /></>;
}
