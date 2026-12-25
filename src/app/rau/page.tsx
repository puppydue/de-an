import { getDb } from "@/data";
import { gioNgay, thuNgay } from "@/domain/dates";
import { currentUser } from "@/services/session";
import { loadShelf } from "@/services/shelf";
import { getSite } from "@/services/site";
import { MuaVu } from "@/ui/mua-vu";
import { Quay } from "@/ui/quay";
import { Site } from "@/ui/site";
import { DemGio } from "@/ui/tuong-tac";
export const metadata = { title: "Rau tuần này" };
export default async function Page() {
  const u = await currentUser(), [s, x] = await Promise.all([getSite(), loadShelf(getDb(), u)]), r = s.round?.round, month = Number(new Date(s.now).toLocaleString("en-US", { timeZone: "Asia/Ho_Chi_Minh", month: "numeric" }));
  return <Site><div className="gan-la"><div className="khung py-10 lg:py-14"><div className="mb-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-end"><div><h1 className="tieu-de">Rau tuần này</h1><p className="mt-3 max-w-prose text-lg text-mo">{r ? `Hái ${thuNgay(r.harvest_on)}, giao ${thuNgay(r.deliver_on)}. Nhận đơn tới ${gioNgay(r.lock_at)}.` : "Chưa có đợt đặt nào đang mở."}</p></div>{r && <DemGio until={r.lock_at} now={s.now} />}</div><Quay list={x.list} hang={x.hang} guest={u?.role !== "household"} /></div></div><section className="khung py-16 lg:py-24"><h2 className="tieu-de">Tháng nào gieo rau gì?</h2><p className="mt-2 mb-6 max-w-prose text-lg text-mo">Rau đúng mùa thì dễ trồng, ít phải phun. Lịch này là giả định cho vùng Đà Nẵng.</p><MuaVu crops={s.crops} month={month} /></section></Site>;
}
