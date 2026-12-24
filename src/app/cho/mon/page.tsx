import Link from "next/link";
import { getDb } from "@/data";
import { thuNgay } from "@/domain/dates";
import { requireUser } from "@/services/session";
import { getSuggestions } from "@/services/suggest";
import { DishPicker, type DishCard } from "@/ui/dish-picker";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Gợi ý món" };
export default async function Page() {
  const u = await requireUser("household"), g = await getSuggestions(getDb(), u), h = g.household;
  const cards: DishCard[] = [...g.picks, ...g.allowed.filter((a) => !g.picks.some((p) => p.dishId === a.dishId))].map((p) => { const d = g.dishes.find((x) => x.id === p.dishId)!; return { id: d.id, photo: d.photo_id, name: d.name, intro: p.intro, cropId: p.cropId, cropName: g.market!.offers.find((o) => o.cropId === p.cropId)!.name, grams: p.grams, selfPrep: d.self_prep, suggested: g.picks.some((x) => x.dishId === d.id), boosted: g.boosted.includes(p.cropId) }; });
  return (
    <><Title note={<>Cho {h.size} người{h.tastes.length ? `, thích ${h.tastes.join(", ")}` : ""}{h.avoid.length ? `, tránh ${h.avoid.join(", ")}` : ""}. <Link className="font-semibold underline" href="/cho/nha-minh">Sửa</Link>. {g.by === "ai" ? "AI chọn trong kho món đã duyệt." : "Chọn theo luật từ kho món đã duyệt."}</>}>Món nấu từ rau sắp hái</Title>
      {g.market && cards.length ? <><p className="phu mb-3">{g.market.round.name}, giao {thuNgay(g.market.round.deliver_on)}. Chợ chỉ bán rau; thịt, cá, gia vị bạn tự mua.</p><DishPicker dishes={cards} roundId={g.market.round.id} offers={g.market.offers} size={h.size} /></> : <Empty>Chưa có rau trong đợt đang mở để gợi ý món.</Empty>}</>
  );
}
