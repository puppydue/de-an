import { getDb } from "@/data";
import { ngay, soKg, thuNgay, tien, vnDate } from "@/domain/dates";
import { payoutTable } from "@/services/payments";
import { requireUser } from "@/services/session";
import { BangSo, DongSo, type So } from "@/ui/o-so";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Tiền chợ trả HTX" };
export default async function Page() {
  const u = await requireUser("manager"), list = await getDb().system((r) => payoutTable(r, u.cooperative_id!)), wait = list.filter((p) => !p.paid).reduce((s, p) => s + p.net, 0);
  return <><Title note="Tính trên số kg khách đã nhận, theo giá lúc khách đặt.">Tiền chợ trả HTX</Title><p className="the mb-5"><span className="phu block">Chợ còn phải trả</span><span className="so-lon text-3xl text-la">{tien(wait)}</span></p>{list.length ? <BangSo>{list.map((p) => <DongSo key={p.round.id} title={p.round.name} sub={`Giao ${thuNgay(p.round.deliver_on)}`} so={[["Rau đã giao", soKg(p.kg)], ["Tiền rau", tien(p.gross)], ...(p.fee ? [["Phí sàn", tien(p.fee)] as So] : []), [p.paid ? "Chợ đã trả" : "Chợ phải trả", tien(p.paid ? p.paid.amount : p.net), "la"]]} end={<span className={`chip ${p.paid ? "" : "chip-nghe"}`}>{p.paid ? `Đã trả ${ngay(vnDate(p.paid.created_at))}` : "Chưa trả"}</span>} />)}</BangSo> : <Empty>Chưa có đợt nào giao xong.</Empty>}</>;
}
