import { notFound } from "next/navigation";
import { endBatch } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { ngay, soKg } from "@/domain/dates";
import { farmBook } from "@/services/farm";
import { todayOf } from "@/services/issues";
import { requireUser } from "@/services/session";
import { BatchHead, METHOD } from "@/ui/batch";
import { ActionForm, Submit } from "@/ui/form";
import { LogList } from "@/ui/log-list";
import { CacLanBao, DoiLuaRau } from "@/ui/so-tay";
import { QuickLog } from "@/ui/quick-log";
import { Field, Title } from "@/ui/shell";
export const metadata = { title: "Sổ của lứa" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, u = await requireUser("farmer"), db = getDb(), today = await todayOf(db);
  const x = await db.read(u, async (r) => ({ k: await farmBook(r), b: await r.get("crop_batches", id), logs: await r.list("farm_logs", { batch_id: id }), fc: await r.list("forecasts", { batch_id: id }) }));
  if (!x.b) notFound();
  const b = x.b, harvested = x.logs.reduce((s, l) => s + (l.kg ?? 0), 0);
  return (
    <div className="grid gap-6"><Title note={`${x.k.plotName(b.plot_id)}, gieo ngày ${ngay(b.sown_on)}`}>{x.k.cropName(b.crop_id)}</Title>
      <article className="the"><BatchHead b={b} crop={x.k.cropName(b.crop_id)} photo={x.k.cropPhoto(b.crop_id)} place={x.k.plotName(b.plot_id)} today={today} />{b.status === "growing" && b.sown_on <= today && <QuickLog batchId={b.id} today={today} />}{b.status !== "growing" && <p className="chip mt-3">{b.status === "harvested" ? `Đã xong, thu ${soKg(b.actual_kg ?? 0)}` : "Lứa hỏng"}</p>}</article>
      <section className="the"><h2 className="mb-5">Đời lứa rau này</h2><DoiLuaRau today={today} lua={{ sownOn: b.sown_on, from: b.harvest_from, to: b.harvest_to }} logs={x.logs.map((l) => ({ kind: l.kind, on: l.happened_on, quarantine: l.quarantine_days }))} /></section>
      <section><h2 className="mb-4">Nhật ký</h2><LogList logs={x.logs} today={today} /></section>
      <section className="the"><h2 className="mb-4">Dự báo ngày hái</h2><CacLanBao today={today} ds={x.fc.map((f) => ({ id: f.id, made_on: f.made_on, method: f.method, ten: METHOD[f.method], harvest_from: f.harvest_from, harvest_to: f.harvest_to, is_chosen: f.is_chosen }))} /></section>
      {b.status === "growing" && b.sown_on <= today && <details className="the"><summary className="flex min-h-11 items-center font-semibold">Kết thúc lứa này</summary><ActionForm action={endBatch} hidden={{ batch: b.id }} confirm="Kết thúc lứa này? Sau đó không ghi thêm được nữa." className="mt-4 grid gap-4"><Field label="Tổng số kg thu được" note={`Đã ghi ${soKg(harvested)}. Rau hỏng hết thì ghi 0.`}><input className="o" type="number" inputMode="decimal" name="kg" min={0} step="any" defaultValue={Math.round(harvested * 100) / 100} /></Field><Submit className="nut nut-ot w-full">Kết thúc lứa</Submit></ActionForm></details>}
    </div>
  );
}
