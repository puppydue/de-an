import { approveMany, approveSowing, judgeSowing, rejectSowing, runSowing } from "@/app/hanh-dong";
import { getDb } from "@/data";
import type { SowingPlan } from "@/data/types";
import { ngay, soKg, thuNgay } from "@/domain/dates";
import { farmBook } from "@/services/farm";
import { todayOf } from "@/services/issues";
import { requireUser } from "@/services/session";
import { CropPhoto } from "@/ui/photo";
import { ActionForm, Submit } from "@/ui/form";
import { Empty, Field, Title } from "@/ui/shell";
export const metadata = { title: "Kế hoạch gieo" };
export default async function Page() {
  const u = await requireUser("manager"), db = getDb(), today = await todayOf(db), x = await db.read(u, async (r) => ({ k: await farmBook(r), plans: await r.list("sowing_plans") }));
  const run = [...x.plans].sort((a, b) => b.created_at.localeCompare(a.created_at))[0]?.run_id, now = x.plans.filter((p) => p.run_id === run), by = (s: SowingPlan["status"]) => now.filter((p) => p.status === s).sort((a, b) => a.sow_on.localeCompare(b.sow_on) || a.id.localeCompare(b.id));
  const where = (p: SowingPlan) => (p.plot_id ? `${x.k.plotName(p.plot_id)}, ${x.k.farmerName(p.farmer_id!)}` : "Mọi luống"), out = by("excluded"), weeks = [...new Set(by("proposed").map((p) => p.sow_on))];
  return (
    <><Title note="Máy đề xuất từ gói tuần, đơn sỉ, đơn lẻ 4 tuần gần nhất và phần khách đặt mà thiếu rau. Bạn sửa, duyệt hoặc từ chối; chưa duyệt thì chưa có gì xảy ra.">Kế hoạch gieo</Title>
      <ActionForm action={runSowing} className="mb-5"><Submit className="nut nut-sang w-full sm:w-auto">{run ? "Tính lại đề xuất" : "Tính đề xuất"}</Submit></ActionForm>
      {!run && <Empty>Chưa có đề xuất. Máy tự tính vào cuối tuần, hoặc bấm nút trên để tính ngay.</Empty>}
      {run && !by("proposed").length && <Empty>Không còn đề xuất nào chờ duyệt.</Empty>}
      {by("proposed").length > 0 && <ActionForm action={approveMany} className="the-so mb-7"><h2>Duyệt một lượt</h2><p className="phu mt-1">Đọc qua, bỏ chọn dòng nào bạn không ưng rồi bấm duyệt. Dòng nào cần sửa diện tích hay đổi luống thì mở phần bên dưới.</p>
        <ul className="mt-4 divide-y divide-vien">{by("proposed").map((p) => <li key={p.id}><label className="viec -mx-2 flex cursor-pointer items-center gap-3 rounded-xl px-2 py-3"><input type="checkbox" name="id" value={p.id} defaultChecked={p.verdict !== "unfit"} className="size-6 shrink-0 accent-la" /><CropPhoto id={p.crop_id} photo={x.k.cropPhoto(p.crop_id)} className="size-14" /><span className="flex-1"><b className="font-semibold">{x.k.cropName(p.crop_id)}, {p.area_m2} m²</b><span className="phu block text-sm">{where(p)}. Gieo {ngay(p.sow_on)}, hái tuần {ngay(p.harvest_week)}</span></span><span className="shrink-0 text-right text-sm"><b className="block text-base tabular-nums">{soKg(p.need_kg)}</b><span className="phu">cần thêm</span></span></label></li>)}</ul>
        <Submit className="nut mt-3 w-full sm:w-auto">Duyệt các dòng đã chọn</Submit></ActionForm>}
      {weeks.length > 0 && <details className="mb-7"><summary className="nut nut-vien w-full sm:w-auto">Xem lý do, sửa hoặc từ chối từng luống</summary><div className="mt-5">
      {weeks.map((w) => <section key={w} className="mb-6"><h3 className="mb-2">Gieo {thuNgay(w)}</h3><div className="grid gap-4 md:grid-cols-2">{by("proposed").filter((p) => p.sow_on === w).map((p) => (
        <article key={p.id} className="the-so"><div className="flex items-center gap-3"><CropPhoto id={p.crop_id} className="size-18" /><div><h3>{x.k.cropName(p.crop_id)}, {p.area_m2} m²</h3><p className="phu">{where(p)}. Hái tuần {ngay(p.harvest_week)}</p></div></div><p className="mt-2">{p.reason}</p>
          <ActionForm action={approveSowing} hidden={{ id: p.id }} className="mt-3"><details className="mb-3"><summary className="flex min-h-11 items-center font-semibold">Sửa trước khi duyệt</summary><div className="mt-2 grid gap-3 sm:grid-cols-2"><Field label="Diện tích (m²)"><input className="o" type="number" name="area" min={1} step="any" defaultValue={p.area_m2} required /></Field><Field label="Ngày gieo"><input className="o" type="date" name="sow" min={today} defaultValue={p.sow_on} required /></Field><div className="sm:col-span-2"><Field label="Hộ và luống"><select className="o" name="plot" defaultValue={p.plot_id!}>{x.k.plots.map((q) => <option key={q.id} value={q.id}>{x.k.farmerName(q.farmer_id)}, {q.name}, {q.area_m2} m²</option>)}</select></Field></div></div></details><Submit>Duyệt, tạo lứa mới</Submit></ActionForm>
          {p.verdict ? <p className="phu mt-3">Bạn chấm: {p.verdict === "fit" ? "hợp lý" : "chưa hợp lý"}{p.verdict_note ? `. ${p.verdict_note}` : ""}</p> : <details className="mt-2"><summary className="flex min-h-11 items-center font-semibold">Đề xuất này có hợp lý không?</summary><ActionForm action={judgeSowing} hidden={{ id: p.id }} className="grid gap-3"><Field label="Vì sao (không bắt buộc)"><input className="o" name="note" maxLength={300} /></Field><div className="grid grid-cols-2 gap-3"><Submit name="verdict" value="fit" className="nut nut-vien w-full">Hợp lý</Submit><Submit name="verdict" value="unfit" className="nut nut-vien w-full">Chưa hợp lý</Submit></div></ActionForm></details>}
          <details className="mt-2"><summary className="flex min-h-11 items-center font-semibold text-ot">Từ chối</summary><ActionForm action={rejectSowing} hidden={{ id: p.id }} className="grid gap-3"><Field label="Lý do"><input className="o" name="reason" required maxLength={300} /></Field><Submit className="nut nut-ot w-full">Từ chối đề xuất này</Submit></ActionForm></details></article>))}</div></section>)}</div></details>}
      {by("unmet").length > 0 && <section className="mb-6"><h2 className="mb-2">Chưa đủ luống</h2><ul className="the divide-y divide-vien py-1 sm:py-1.5">{by("unmet").map((p) => <li key={p.id} className="py-3">{p.reason}</li>)}</ul></section>}
      {by("approved").length > 0 && <section className="mb-6"><h2 className="mb-2">Đã duyệt</h2><ul className="the divide-y divide-vien py-1 sm:py-1.5">{by("approved").map((p) => <li key={p.id} className="py-3 font-semibold">{x.k.cropName(p.crop_id)}, {p.area_m2} m², {where(p)}, gieo {ngay(p.sow_on)}</li>)}</ul></section>}
      {by("rejected").length > 0 && <section className="mb-6"><h2 className="mb-2">Đã từ chối</h2><ul className="the divide-y divide-vien py-1 sm:py-1.5">{by("rejected").map((p) => <li key={p.id} className="py-3"><p className="font-semibold">{x.k.cropName(p.crop_id)}, {where(p)}</p><p className="phu">{p.reason}</p></li>)}</ul></section>}
      {out.length > 0 && <details className="the"><summary className="flex min-h-11 items-center font-semibold">{out.length} trường hợp bị loại và vì sao</summary><ul className="mt-2 divide-y divide-vien">{out.map((p) => <li key={p.id} className="py-3"><p className="font-semibold">{x.k.cropName(p.crop_id)}, gieo {ngay(p.sow_on)}: {where(p)}</p><p className="phu">{p.reason}</p></li>)}</ul></details>}</>
  );
}
