import { gioNgay, thuNgay } from "@/domain/dates";
import { getSite } from "@/services/site";
import { Site } from "@/ui/site";
import { CropCard } from "@/ui/site-cards";
export const metadata = { title: "Rau tuần này" };
export default async function Page() {
  const s = await getSite(), now = s.crops.filter((c) => c.now), later = s.crops.filter((c) => !c.now), grid = "grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 lg:grid-cols-4";
  return <Site><div className="khung py-10 lg:py-14"><h1>Rau tuần này</h1><p className="mt-2 mb-8 max-w-prose text-lg text-mo">{s.round ? `Hái ${thuNgay(s.round.round.harvest_on)}, giao ${thuNgay(s.round.round.deliver_on)}. Nhận đơn tới ${gioNgay(s.round.round.lock_at)}.` : "Chưa có đợt đặt nào đang mở."}</p><div className={grid}>{now.map((c) => <CropCard key={c.id} c={c} />)}</div>{later.length > 0 && <><h2 className="mt-14 mb-6">Chưa tới lứa</h2><div className={grid}>{later.map((c) => <CropCard key={c.id} c={c} />)}</div></>}</div></Site>;
}
