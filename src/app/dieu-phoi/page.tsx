import Link from "next/link";
import { openMarket } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { ngay, soKg, ThuNgay, tien } from "@/domain/dates";
import { marketHome } from "@/services/dashboard";
import { ownNotices } from "@/services/notices";
import { requireUser } from "@/services/session";
import { Bang, CotChong, Khung, ThanhNgang } from "@/ui/bieu-do";
import { ActionForm, Submit } from "@/ui/form";
import { Notices } from "@/ui/notices";
import { Title } from "@/ui/shell";
import { CacBuocMo, DuongDot, DuongRau, MayDaLam, ViecCanLam } from "@/ui/tong-quan";
import { DemGio } from "@/ui/tuong-tac";
export const metadata = { title: "Tổng quan chợ" };
export default async function Page() {
  const u = await requireUser("coordinator"), db = getDb(), [h, news] = await Promise.all([marketHome(db, u), db.read(u, (r) => ownNotices(r, u, true))]), c = h.current, list = h.perRound.slice(-8), at = Math.max(0, c ? list.findIndex((r) => r.id === c.id) : list.length - 1), last = list[at], before = list[at - 1], on = h.autoRound.on, short = (n: string) => n.replace(/^Đợt /, "");
  return (
    <><Title note={on ? `Chợ đang tự chạy. ${ThuNgay(h.today)}` : `Chợ chưa tự mở đợt. ${ThuNgay(h.today)}`} action={<ActionForm action={openMarket} hidden={{ on: on ? "0" : "1" }} confirm={on ? "Tạm dừng mở đợt mới? Đợt đang chạy vẫn đi tới lúc giao xong." : undefined}><Submit className={on ? "nut nut-vien" : "nut"}>{on ? "Tạm dừng nhận đợt mới" : "Mở chợ"}</Submit></ActionForm>}>Tổng quan</Title>
      <DuongRau steps={h.flow} />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_352px] lg:items-start"><div className="grid gap-6"><Notices list={news} max={2} /><ViecCanLam title="Việc cần bạn" tasks={h.tasks} max={6} empty="Không có việc nào cần bạn. Máy đang lo hết." />
        <Khung title="Tiền rau từng đợt" note={last ? `${last.name}: ${last.orders} đơn, ${soKg(last.kg)}, ${tien(last.money)}${before ? `. Đợt trước ${tien(before.money)}` : ""}` : undefined} table={<Bang head={["Đợt", "Ngày hái", "Đơn", "Rau", "Tiền"]} rows={list.map((r) => [r.name, ngay(r.harvestOn), r.orders, soKg(r.kg), tien(r.money)])} />}><CotChong title="Tiền rau từng đợt" fmt="tien" series={[{ key: "money", name: "Tiền rau" }]} data={list.map((r) => ({ label: short(r.name), full: r.name, values: { money: r.money }, note: `${r.orders} đơn, ${soKg(r.kg)}` }))} /></Khung>
        {h.open && <Khung title={`${h.open.name}: rau đã đặt và còn trống`} table={<Bang head={["Rau", "Đã đặt", "Còn"]} rows={h.stock.map((s) => [s.name, soKg(s.booked), soKg(s.left)])} />}><ThanhNgang fmt="kg" second={["Đã đặt", "Còn trống"]} rows={h.stock.map((s) => ({ key: s.id, name: s.name, value: s.booked, rest: s.left }))} /></Khung>}</div>
        <div className="grid gap-6"><CacBuocMo steps={h.steps} on={on} />
          {c && <section className="the-so"><h2>{c.name}</h2>{c.status === "open" && <div className="mt-3"><p className="phu mb-2">Khóa đơn sau</p><DemGio until={c.lock_at} now={Date.parse(h.now)} /></div>}<div className="mt-5"><DuongDot r={c} today={h.today} now={h.now} /></div><Link href={`/dieu-phoi/dot/${c.id}`} className="lien-nho mt-3">Xem đơn của đợt</Link></section>}
          <MayDaLam rows={h.did} more={{ href: "/dieu-phoi/thay-doi", label: "Xem mọi thay đổi" }} /></div></div></>
  );
}
