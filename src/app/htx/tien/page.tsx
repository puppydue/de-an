import { getDb } from "@/data";
import { ngay, soKg, thuNgay, tien, vnDate } from "@/domain/dates";
import { payoutTable } from "@/services/payments";
import { requireUser } from "@/services/session";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Tiền chợ trả HTX" };
export default async function Page() {
  const u = await requireUser("manager"), list = await getDb().system((r) => payoutTable(r, u.cooperative_id!)), wait = list.filter((p) => !p.paid).reduce((s, p) => s + p.net, 0);
  return <><Title note="Tính trên số kg khách đã nhận, theo giá lúc khách đặt.">Tiền chợ trả HTX</Title><p className="the mb-5"><span className="phu block">Chợ còn phải trả</span><span className="so-lon text-3xl text-la">{tien(wait)}</span></p>{list.length ? <ul className="the divide-y divide-vien py-1">{list.map((p) => <li key={p.round.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3"><span className="flex-1 basis-52"><b>{p.round.name}</b>, giao {thuNgay(p.round.deliver_on)}<span className="phu block">{soKg(p.kg)}, tiền rau {tien(p.gross)}{p.fee ? `, phí sàn ${tien(p.fee)}` : ""}</span></span><b>{tien(p.paid ? p.paid.amount : p.net)}</b><span className={`chip ${p.paid ? "" : "chip-nghe"}`}>{p.paid ? `Đã trả ${ngay(vnDate(p.paid.created_at))}` : "Chưa trả"}</span></li>)}</ul> : <Empty>Chưa có đợt nào giao xong.</Empty>}</>;
}
