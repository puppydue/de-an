import Link from "next/link";
import { ANH } from "@/config/anh";
import { getDb } from "@/data";
import { thuNgay } from "@/domain/dates";
import { requireUser } from "@/services/session";
import { hangCua } from "@/services/shelf";
import { getSite } from "@/services/site";
import { getSuggestions } from "@/services/suggest";
import { DishPicker, type DishCard } from "@/ui/dish-picker";
import { Empty, Title } from "@/ui/shell";
import { TabThucDon } from "@/ui/thuc-don-tab";
export const metadata = { title: "Gợi ý món" };
export default async function Page() {
  const u = await requireUser("household"), [g, site] = await Promise.all([getSuggestions(getDb(), u), getSite()]), h = g.household;
  const cards: DishCard[] = [...g.picks, ...g.allowed.filter((a) => !g.picks.some((p) => p.dishId === a.dishId))].map((p) => {
    const d = g.dishes.find((x) => x.id === p.dishId)!, suggested = g.picks.some((x) => x.dishId === d.id), like = d.tags.filter((t) => h.tastes.includes(t));
    // Lý do lấy từ số liệu thật của nhà và của chợ, không phải lời quảng cáo.
    const why = p.swapped ? p.intro : like.length ? `Nhà mình thích ${like.join(", ")}` : g.boosted.includes(p.cropId) ? "Rau đang cần người đặt" : null;
    return { id: d.id, photo: d.photo_id, hasPhoto: !!ANH[d.id], name: d.name, intro: p.intro, cropId: p.cropId, cropName: g.market!.offers.find((o) => o.cropId === p.cropId)!.name, grams: p.grams / h.size, tags: d.tags, minutes: site.dishes.find((x) => x.id === d.id)?.recipe.minutes ?? 20, selfPrep: d.self_prep, suggested, why };
  });
  return (
    <><Title duoi={<TabThucDon at="toi" />} note={<>Đã bỏ món nhà mình không ăn được{h.avoid.length ? ` (${h.avoid.join(", ")})` : ""}. <Link className="lien-sang" href="/cho/nha-minh">Sửa khẩu vị</Link>. {g.by === "ai" ? "AI chọn trong kho món đã duyệt." : "Chọn theo luật từ kho món đã duyệt."}</>}>Tối nay ăn gì?</Title>
      {g.market && cards.length ? <><p className="phu mb-4">Rau giao {thuNgay(g.market.round.deliver_on)}. Chợ chỉ bán rau; thịt, cá, gia vị bạn tự mua.</p><DishPicker dishes={cards} hang={hangCua([g.market])} size={h.size} /></> : <Empty>Chưa có rau trong đợt đang mở để gợi ý món.</Empty>}</>
  );
}
