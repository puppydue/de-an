import { finishHarvest, startHarvest } from "@/app/hanh-dong";
import { getDb } from "@/data";
import type { Allocation } from "@/data/types";
import { ngay, grams, kgOf, soKg, thuNgay, ThuNgay } from "@/domain/dates";
import { byHurry } from "@/domain/perish";
import { shelves } from "@/services/coop-crops";
import { farmBook } from "@/services/farm";
import { todayOf } from "@/services/issues";
import { requireUser } from "@/services/session";
import { Cog } from "lucide-react";
import Link from "next/link";
import { CropPhoto } from "@/ui/photo";
import { ActionForm, Submit } from "@/ui/form";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Phiếu hái" };
const LABEL = { new: "Chưa hái", harvesting: "Đang hái", gathered: "Đã gom" } as const;
const total = (xs: Allocation[], actual = false) => kgOf(xs.reduce((s, a) => s + grams(actual ? a.actual_kg ?? a.kg : a.kg), 0));
export default async function Page() {
  const u = await requireUser("manager"), db = getDb(), today = await todayOf(db);
  const x = await db.read(u, async (r) => ({ k: await farmBook(r), tickets: await r.list("harvest_tickets"), allocs: await r.list("allocations", { status: "active" }), rounds: await r.list("sale_rounds"), coop: (await r.get("cooperatives", u.cooperative_id!))!, shelf: await shelves(r), reports: await r.list("harvest_reports") }));
  const tickets = x.tickets.map((t) => ({ t, round: x.rounds.find((r) => r.id === t.round_id)!, lines: x.allocs.filter((a) => a.round_id === t.round_id) })).sort((a, b) => b.round.harvest_on.localeCompare(a.round.harvest_on));
  return (
    <><Title note={`Chỉ hái đúng số trong phiếu. Rau phải giao nhanh xếp trước. Gom về ${x.coop.gather_point}.`}>Phiếu hái</Title>
      {!tickets.length && <Empty>Chưa có phiếu. Phiếu tự tạo khi điều phối khóa đợt đặt.</Empty>}
      <div className="grid gap-3.5">{tickets.map(({ t, round, lines }, at) => {
        const said = (batch: string) => x.reports.find((r) => r.id === `${t.round_id}:${batch}`)?.kg, hours = (crop: string) => x.shelf(u.cooperative_id!, crop).deliverHours, batches = byHurry([...new Set(lines.map((a) => a.batch_id))].map((id) => ({ b: x.k.batches.find((b) => b.id === id)!, list: lines.filter((a) => a.batch_id === id) })), (y) => hours(y.b.crop_id));
        const phieu = <article key={t.id} className="phieu" data-xong={t.status === "gathered" || undefined}><header className="phieu-dau"><div className="flex flex-wrap items-center gap-3"><h2 className="flex-1 text-3xl">{round.name}</h2><span className={`chip ${t.status === "gathered" ? "" : "chip-nghe"}`}>{LABEL[t.status]}</span></div>
          <dl className="so-deu mt-4 flex flex-wrap gap-x-9 gap-y-3">{([["Ngày hái", ThuNgay(round.harvest_on)], [t.status === "gathered" ? "Đã hái" : "Cần hái", soKg(total(lines, true))], ["Số giỏ", new Set(lines.map((a) => a.preorder_id)).size], ["Số lứa", batches.length]] as const).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></header><div className="phieu-than">
          <ol className="grid grid-cols-3 gap-1.5" aria-label="Các bước của phiếu">{(["new", "harvesting", "gathered"] as const).map((k, i, all) => <li key={k} className={`text-sm ${all.indexOf(t.status) >= i ? "font-semibold text-la-dam" : "text-mo"}`}><span className={`mb-1 block h-2 rounded-full ${all.indexOf(t.status) >= i ? "bg-la" : "bg-vien"}`} />{["Có phiếu", "Đang hái", "Đã gom"][i]}</li>)}</ol>
          {t.status !== "gathered" && <p className="mt-3 flex gap-2 rounded-xl bg-nen px-3.5 py-2.5 text-[15px]"><Cog className="mt-0.5 size-5 shrink-0 text-la" aria-hidden="true" /><span>{t.status === "new" ? x.coop.auto.start ? "Máy tự mở phiếu từ 5 giờ sáng ngày hái." : "Bạn bấm bắt đầu hái khi tới ngày." : x.coop.auto.finish ? "Mọi hộ báo đủ số kg thì máy tự chốt. Có hộ báo hụt thì chờ bạn xem." : "Số các hộ báo đã điền sẵn, bạn xem rồi chốt."} <Link href="/htx/tu-dong" className="lien">Đổi</Link></span></p>}
          {t.status === "harvesting" ? (
            <ActionForm action={finishHarvest} hidden={{ ticket: t.id }} confirm="Báo đã gom xong? Số kg hụt sẽ hoàn tiền cho khách." className="mt-3 grid gap-3">{batches.map(({ b, list }) => <label key={b.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-nen p-3"><CropPhoto id={b.crop_id} photo={x.k.cropPhoto(b.crop_id)} className="size-12" /><span className="min-w-36 flex-1 leading-snug font-semibold">{x.k.cropName(b.crop_id)}<span className="phu block text-sm font-normal">{x.k.farmerName(b.farmer_id)}</span></span><span className="min-w-16 text-sm"><span className="block text-mo">Cần</span><b className="tabular-nums">{soKg(total(list))}</b></span><span className="min-w-20 text-sm"><span className="block text-mo">Hộ báo</span>{said(b.id) === undefined ? <span>Chưa báo</span> : <b className={`tabular-nums ${said(b.id)! < total(list) ? "text-ot" : "text-la"}`}>{soKg(said(b.id)!)}</b>}</span><span className="flex items-center gap-2"><input className="o w-28" type="number" inputMode="decimal" name={`kg:${b.id}`} min={0} max={total(list)} step="any" key={said(b.id) ?? "cho"} defaultValue={said(b.id) ?? total(list)} required aria-label={`Số kg hái được, ${x.k.cropName(b.crop_id)} của ${x.k.farmerName(b.farmer_id)}`} />kg</span></label>)}<Submit>Đã gom xong</Submit></ActionForm>
          ) : <ul className="mt-3 divide-y divide-vien">{batches.map(({ b, list }) => <li key={b.id} className="flex items-center gap-4 py-3"><CropPhoto id={b.crop_id} photo={x.k.cropPhoto(b.crop_id)} className="size-16" /><span className="flex-1 leading-snug"><b className="font-semibold">{x.k.cropName(b.crop_id)}</b><span className="phu block text-sm">{x.k.farmerName(b.farmer_id)}, {x.k.plotName(b.plot_id).toLowerCase()}</span></span><span className="text-right leading-snug"><b className="font-dau text-2xl font-extrabold tabular-nums">{soKg(total(list, true))}</b><span className="phu block text-sm">Giao trong {hours(b.crop_id)} giờ</span></span></li>)}</ul>}
          {t.status === "new" && (today < round.harvest_on ? <p className="phu mt-3">Nút bắt đầu hái mở vào {thuNgay(round.harvest_on)}.</p> : <ActionForm action={startHarvest} hidden={{ ticket: t.id }} className="mt-3"><Submit>Bắt đầu hái</Submit></ActionForm>)}
          <details className="mt-3"><summary className="flex min-h-11 items-center font-semibold">Chia theo từng giỏ và lý do</summary><ul className="mt-2 divide-y divide-vien">{lines.map((a) => <li key={a.id} className="grid gap-x-4 gap-y-0.5 py-2.5 sm:grid-cols-[8rem_1fr_auto]"><b className="font-semibold">{a.preorder_id}</b><span>{x.k.cropName(a.crop_id)}<span className="phu block text-sm">{a.reason}</span></span><span className="tabular-nums sm:text-right"><b>{soKg(a.actual_kg ?? a.kg)}</b>{a.actual_kg !== null && a.actual_kg < a.kg && <span className="block text-sm text-ot">Hụt {soKg(kgOf(grams(a.kg) - grams(a.actual_kg)))}</span>}</span></li>)}</ul></details></div></article>;
        // Phiếu cũ đã gom xong thì gập lại một dòng, muốn xem thì chạm
        return at > 0 && t.status === "gathered" ? <details key={t.id} className="phieu-cu"><summary><b>{round.name}</b><span>Hái {ngay(round.harvest_on)}</span><span>{soKg(total(lines, true))}</span></summary>{phieu}</details> : phieu;
      })}</div></>
  );
}
