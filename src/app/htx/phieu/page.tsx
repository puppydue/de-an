import { finishHarvest, startHarvest } from "@/app/hanh-dong";
import { getDb } from "@/data";
import type { Allocation } from "@/data/types";
import { grams, kgOf, soKg, thuNgay } from "@/domain/dates";
import { byHurry } from "@/domain/perish";
import { shelves } from "@/services/coop-crops";
import { farmBook } from "@/services/farm";
import { todayOf } from "@/services/issues";
import { requireUser } from "@/services/session";
import { CropPhoto } from "@/ui/photo";
import { ActionForm, Submit } from "@/ui/form";
import { Empty, Title } from "@/ui/shell";
export const metadata = { title: "Phiếu hái" };
const LABEL = { new: "Chưa hái", harvesting: "Đang hái", gathered: "Đã gom" } as const;
const total = (xs: Allocation[], actual = false) => kgOf(xs.reduce((s, a) => s + grams(actual ? a.actual_kg ?? a.kg : a.kg), 0));
export default async function Page() {
  const u = await requireUser("manager"), db = getDb(), today = await todayOf(db);
  const x = await db.read(u, async (r) => ({ k: await farmBook(r), tickets: await r.list("harvest_tickets"), allocs: await r.list("allocations", { status: "active" }), rounds: await r.list("sale_rounds"), coop: (await r.get("cooperatives", u.cooperative_id!))!, shelf: await shelves(r) }));
  const tickets = x.tickets.map((t) => ({ t, round: x.rounds.find((r) => r.id === t.round_id)!, lines: x.allocs.filter((a) => a.round_id === t.round_id) })).sort((a, b) => b.round.harvest_on.localeCompare(a.round.harvest_on));
  return (
    <><Title note={`Chỉ hái đúng số trong phiếu. Rau phải giao nhanh xếp trước. Gom về ${x.coop.gather_point}.`}>Phiếu hái</Title>
      {!tickets.length && <Empty>Chưa có phiếu. Phiếu tự tạo khi điều phối khóa đợt đặt.</Empty>}
      <div className="grid gap-5">{tickets.map(({ t, round, lines }) => {
        const hours = (crop: string) => x.shelf(u.cooperative_id!, crop).deliverHours, batches = byHurry([...new Set(lines.map((a) => a.batch_id))].map((id) => ({ b: x.k.batches.find((b) => b.id === id)!, list: lines.filter((a) => a.batch_id === id) })), (y) => hours(y.b.crop_id));
        return <article key={t.id} className="the"><div className="flex flex-wrap items-center gap-2"><h2 className="flex-1">{round.name}, hái {thuNgay(round.harvest_on)}</h2><span className={`chip ${t.status === "gathered" ? "" : "chip-nghe"}`}>{LABEL[t.status]}</span></div>
          <p className="mt-1 font-semibold">{t.status === "gathered" ? "Đã hái" : "Cần hái"} {soKg(total(lines, true))} cho {new Set(lines.map((a) => a.preorder_id)).size} giỏ</p>
          {t.status === "harvesting" ? (
            <ActionForm action={finishHarvest} hidden={{ ticket: t.id }} confirm="Báo đã gom xong? Số kg hụt sẽ hoàn tiền cho khách." className="mt-3 grid gap-3">{batches.map(({ b, list }) => <label key={b.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-nen p-3"><CropPhoto id={b.crop_id} photo={x.k.cropPhoto(b.crop_id)} className="size-12" /><span className="min-w-36 flex-1 font-semibold">{x.k.cropName(b.crop_id)}, {x.k.farmerName(b.farmer_id)}<span className="phu block font-normal">Cần {soKg(total(list))}</span></span><span className="flex items-center gap-2"><input className="o w-28" type="number" inputMode="decimal" name={`kg:${b.id}`} min={0} max={total(list)} step="any" defaultValue={total(list)} required aria-label={`Số kg hái được, ${x.k.cropName(b.crop_id)} của ${x.k.farmerName(b.farmer_id)}`} />kg</span></label>)}<Submit>Đã gom xong</Submit></ActionForm>
          ) : <ul className="mt-3 divide-y divide-vien">{batches.map(({ b, list }) => <li key={b.id} className="flex items-center gap-3 py-2"><CropPhoto id={b.crop_id} photo={x.k.cropPhoto(b.crop_id)} className="size-12" /><span className="flex-1"><b>{x.k.cropName(b.crop_id)}</b>, {x.k.farmerName(b.farmer_id)}, {x.k.plotName(b.plot_id).toLowerCase()}<span className="phu block">Giao trong {hours(b.crop_id)} giờ sau khi hái</span></span><b>{soKg(total(list, true))}</b></li>)}</ul>}
          {t.status === "new" && (today < round.harvest_on ? <p className="phu mt-3">Nút bắt đầu hái mở vào {thuNgay(round.harvest_on)}.</p> : <ActionForm action={startHarvest} hidden={{ ticket: t.id }} className="mt-3"><Submit>Bắt đầu hái</Submit></ActionForm>)}
          <details className="mt-3"><summary className="flex min-h-11 items-center font-semibold">Chia theo từng giỏ và lý do</summary><ul className="mt-2 divide-y divide-vien">{lines.map((a) => <li key={a.id} className="py-2"><p className="font-semibold">{a.preorder_id}: {soKg(a.actual_kg ?? a.kg)} {x.k.cropName(a.crop_id).toLowerCase()}{a.actual_kg !== null && a.actual_kg < a.kg ? ` (hụt ${soKg(kgOf(grams(a.kg) - grams(a.actual_kg)))})` : ""}</p><p className="phu">{a.reason}</p></li>)}</ul></details></article>;
      })}</div></>
  );
}
