import { gioNgay, thuNgay } from "@/domain/dates";
import { getSite } from "@/services/site";
import { Site } from "@/ui/site";
import { MuaVu } from "@/ui/mua-vu";
import { CropCard } from "@/ui/site-cards";
export const metadata = { title: "Rau tuần này" };
export default async function Page() {
  const s = await getSite(), now = s.crops.filter((c) => c.now), later = s.crops.filter((c) => !c.now), top = Math.max(0, ...now.map((c) => c.now!.leftKg)), month = Number(new Date(s.now).toLocaleString("en-US", { timeZone: "Asia/Ho_Chi_Minh", month: "numeric" })), grid = "grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4";
  return <Site><div className="khung py-10 lg:py-14"><h1 className="tieu-de">Rau tuần này</h1><p className="mt-2 mb-8 max-w-prose text-lg text-mo">{s.round ? `Hái ${thuNgay(s.round.round.harvest_on)}, giao ${thuNgay(s.round.round.deliver_on)}. Nhận đơn tới ${gioNgay(s.round.round.lock_at)}.` : "Chưa có đợt đặt nào đang mở."}</p><div className={grid}>{[...now, ...later].map((c) => <CropCard key={c.id} c={c} top={top} className="h-[300px] lg:h-[400px]" />)}</div><section className="mt-16 lg:mt-24"><h2 className="tieu-de">Tháng nào gieo rau gì?</h2><p className="mt-2 mb-6 max-w-prose text-lg text-mo">Rau đúng mùa thì dễ trồng, ít phải phun. Lịch này là giả định cho vùng Đà Nẵng.</p><MuaVu crops={s.crops} month={month} /></section></div></Site>;
}
