import { Banknote, ClipboardList, Star, UsersRound, Weight } from "lucide-react";
import Link from "next/link";
import { openMarket } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { doc } from "@/domain/chart";
import { ngay, soKg, ThuNgay, tien } from "@/domain/dates";
import { marketHome } from "@/services/dashboard";
import { ownNotices } from "@/services/notices";
import { requireUser } from "@/services/session";
import { Bang, CotChong, Khung, ThanhNgang } from "@/ui/bieu-do";
import { ActionForm, Submit } from "@/ui/form";
import { Notices } from "@/ui/notices";
import { Title } from "@/ui/shell";
import { CacBuocMo, DuongDot, DuongRau, HangSo, MayDaLam, OSo, ViecCanLam } from "@/ui/tong-quan";
import { DemGio } from "@/ui/tuong-tac";
export const metadata = { title: "Tổng quan chợ" };
export default async function Page() {
  const u = await requireUser("coordinator"), db = getDb(), [h, news] = await Promise.all([marketHome(db, u), db.read(u, (r) => ownNotices(r, u, true))]), c = h.current, list = h.perRound.slice(-8), at = Math.max(0, c ? list.findIndex((r) => r.id === c.id) : list.length - 1), last = list[at], before = list[at - 1], back = h.homes ? h.perRound.reduce((s, r) => s + r.back, 0) : 0, on = h.autoRound.on, short = (n: string) => n.replace(/^Đợt /, "");
  const STEP: [string, string][] = [["placed", "Chờ tiền"], ["paid", "Đã trả tiền"], ["matched", "Đã khớp"], ["harvesting", "Đang hái"], ["delivering", "Đang giao"], ["delivered", "Đã giao"]], TICKET = { new: ["Chưa hái", "chip-xam"], harvesting: ["Đang hái", "chip-nghe"], gathered: ["Đã gom", ""] } as const;
  return (
    <><Title note={c ? <>{c.name} {c.status === "open" ? "đang nhận đơn" : "đang hái và giao"}. {ThuNgay(h.today)}.</> : `${ThuNgay(h.today)}. Chưa có đợt nào đang chạy.`} action={<>{c && <Link href={`/dieu-phoi/dot/${c.id}`} className="nut nut-ma mui-ten">Mở {c.name.toLowerCase()}</Link>}<ActionForm action={openMarket} hidden={{ on: on ? "0" : "1" }} confirm={on ? "Tạm dừng mở đợt mới? Đợt đang chạy vẫn đi tới lúc giao xong." : undefined}><Submit className={on || c ? "nut nut-mo" : "nut nut-ma"}>{on ? "Tạm dừng nhận đợt mới" : "Mở chợ"}</Submit></ActionForm></>} duoi={c && <DuongDot r={c} today={h.today} now={h.now} />}>Hôm nay ở chợ</Title>
      <HangSo><OSo Icon={ClipboardList} label={last ? `Đơn của ${last.name.toLowerCase()}` : "Đơn"} value={last?.orders ?? 0} note={before ? `Đợt trước ${before.orders} đơn` : undefined} href="/dieu-phoi/dot" /><OSo Icon={Weight} label="Rau khách đặt đợt này" value={soKg(last?.kg ?? 0)} note={before ? `Đợt trước ${soKg(before.kg)}` : undefined} href="/dieu-phoi/dot" /><OSo Icon={Banknote} label="Tiền rau đợt này" value={tien(last?.money ?? 0)} note={before ? `Đợt trước ${tien(before.money)}` : undefined} href="/dieu-phoi/tien" /><OSo Icon={h.rating ? Star : UsersRound} label={h.rating ? "Khách chấm" : "Nhà đã đặt"} value={h.rating ? `${h.rating.mean.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}/5` : h.homes} note={`${h.homes} trên ${h.allHomes} nhà đã từng đặt`} href="/dieu-phoi/gop-y" /></HangSo>
      <section className="mt-5"><h2 className="mb-3">{on ? "Chợ đang tự chạy" : "Chợ chưa tự mở đợt"}</h2><DuongRau steps={h.flow} /></section>
      <div className="mt-5"><Notices list={news} max={2} /></div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start"><div className="grid gap-5"><ViecCanLam title="Việc cần bạn" tasks={h.tasks} max={7} empty="Không có việc nào cần bạn. Máy đang lo hết." />
        <Khung title="Tiền rau từng đợt" table={<Bang head={["Đợt", "Ngày hái", "Đơn", "Rau", "Tiền"]} rows={list.map((r) => [r.name, ngay(r.harvestOn), r.orders, soKg(r.kg), tien(r.money)])} />}><CotChong title="Tiền rau từng đợt" fmt="tien" series={[{ key: "money", name: "Tiền rau" }]} data={list.map((r) => ({ label: short(r.name), full: r.name, values: { money: r.money }, note: `${r.orders} đơn, ${soKg(r.kg)}` }))} /></Khung>
        <Khung title="Khách mới và khách quay lại" note={back ? "Quay lại là nhà đã từng đặt ở đợt trước" : undefined} table={<Bang head={["Đợt", "Nhà mới", "Nhà quay lại"]} rows={list.map((r) => [r.name, r.fresh, r.back])} />}><CotChong title="Khách mới và khách quay lại" fmt="don" series={[{ key: "back", name: "Quay lại" }, { key: "fresh", name: "Mới" }]} data={list.map((r) => ({ label: short(r.name), full: r.name, values: { back: r.back, fresh: r.fresh } }))} /></Khung></div>
        <div className="grid gap-5">
          {c && <section className="the-so"><h2>Đơn của {c.name.toLowerCase()}</h2>{c.status === "open" && <div className="mt-3"><p className="phu mb-2 text-[15px]">Khóa đơn sau</p><DemGio until={c.lock_at} now={Date.parse(h.now)} /></div>}
            <ul className="mt-5 grid gap-1.5">{STEP.map(([k, l]) => { const n = c.counts[k] ?? 0, all = Math.max(1, STEP.reduce((t, [x]) => t + (c.counts[x] ?? 0), 0)); return <li key={k} className="relative flex items-center justify-between overflow-clip rounded-lg bg-nen px-3.5 py-2"><i className="thanh-moc absolute inset-y-0 left-0 bg-[#d5e7bd]" style={{ width: `${(n / all) * 100}%` }} aria-hidden="true" /><span className="relative">{l}</span><b className={`relative font-dau text-xl font-extrabold tabular-nums ${n ? "" : "text-mo"}`}>{n}</b></li>; })}</ul>{c.tickets.length > 0 && <ul className="mt-4 divide-y divide-vien">{c.tickets.map((t) => <li key={t.coop} className="flex items-center justify-between gap-3 py-2.5"><span className="font-medium">{t.coop}</span><span className={`chip ${TICKET[t.status][1]}`}>{TICKET[t.status][0]}</span></li>)}</ul>}</section>}
          <CacBuocMo steps={h.steps} on={on} />
          <MayDaLam rows={h.did} more={{ href: "/dieu-phoi/thay-doi", label: "Xem mọi thay đổi" }} /></div></div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Khung title={h.open ? `${h.open.name}: rau nào còn nhiều?` : "Rau nào còn nhiều?"} action={h.stock.some((s) => s.left > 0) ? <Link href="/dieu-phoi/tiep-thi" className="lien-nho">Mời đúng nhà mua</Link> : undefined} table={<Bang head={["Rau", "Đã đặt", "Còn"]} rows={h.stock.map((s) => [s.name, soKg(s.booked), soKg(s.left)])} />}><ThanhNgang fmt="kg" second={["Đã đặt", "Còn trống"]} rows={h.stock.map((s) => ({ key: s.id, name: s.name, value: s.booked, rest: s.left }))} /></Khung>
        <Khung title="Rau giao qua chợ của từng HTX" note="Mọi đợt cộng lại" action={<Link href="/dieu-phoi/quan-ly/htx" className="lien-nho">Hợp tác xã</Link>} table={<Bang head={["HTX", "Đã giao"]} rows={h.share.map((s) => [s.name, doc(s.kg, "kg")])} />}><ThanhNgang fmt="kg" rows={h.share.map((s) => ({ key: s.id, name: s.name, value: s.kg }))} /></Khung></div></>
  );
}
