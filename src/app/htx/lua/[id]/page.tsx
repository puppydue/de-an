import { notFound } from "next/navigation";
import { editForecast } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { ngay, tien } from "@/domain/dates";
import { floorPrice } from "@/domain/price";
import { farmBook } from "@/services/farm";
import { todayOf } from "@/services/issues";
import { requireUser } from "@/services/session";
import { BatchHead, METHOD } from "@/ui/batch";
import { ActionForm, Submit } from "@/ui/form";
import { LogList } from "@/ui/log-list";
import { LuoiSo } from "@/ui/o-so";
import { Field } from "@/ui/shell";
export const metadata = { title: "Sửa dự báo" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, u = await requireUser("manager"), db = getDb(), today = await todayOf(db);
  const x = await db.read(u, async (r) => ({ k: await farmBook(r), b: await r.get("crop_batches", id), logs: await r.list("farm_logs", { batch_id: id }), fc: await r.list("forecasts", { batch_id: id }), chi: (await r.list("finance_entries", { batch_id: id, kind: "expense" })).reduce((s, f) => s + f.amount, 0), coop: (await r.get("cooperatives", u.cooperative_id!))! }));
  if (!x.b) notFound();
  const b = x.b, floor = floorPrice(x.chi, b.actual_kg ?? b.expected_kg, b.actual_kg === null ? x.coop.loss_rate : 0), price = x.k.crops.find((c) => c.id === b.crop_id)!.price_per_kg;
  return (
    <div className="grid gap-6"><article className="the"><BatchHead b={b} crop={x.k.cropName(b.crop_id)} photo={x.k.cropPhoto(b.crop_id)} place={`${x.k.farmerName(b.farmer_id)}, ${x.k.plotName(b.plot_id).toLowerCase()}`} today={today} />{floor && <div className="mt-5"><h3 className="mb-2">Giá có đủ bù tiền đã chi?</h3><LuoiSo so={[["Hộ đã chi", tien(floor.expense)], ["Nên bán từ", `${tien(floor.perKg)}/kg`], ["Chợ đang bán", `${tien(price)}/kg`, price < floor.perKg ? "ot" : "la"]]} />{price < floor.perKg && <p className="mt-2 font-medium text-ot">Giá chợ đang thấp hơn tiền hộ đã chi.</p>}</div>}</article>
      {b.status === "growing" && <section className="the"><h2>Sửa dự báo</h2><p className="phu mb-4">Số bạn sửa được ưu tiên hơn máy tính, nhưng không vượt được ngày hết cách ly thuốc. Để trống hai ô ngày thì quay về máy tính.</p>
        <ActionForm key={`${b.manual_from}${b.expected_kg}`} action={editForecast} hidden={{ batch: b.id }} className="grid gap-4 sm:grid-cols-2"><Field label="Hái từ ngày"><input className="o" type="date" name="from" defaultValue={b.manual_from ?? ""} /></Field><Field label="Đến ngày"><input className="o" type="date" name="to" defaultValue={b.manual_to ?? ""} /></Field><Field label="Sản lượng dự kiến (kg)"><input className="o" type="number" name="kg" min={0.1} step="any" defaultValue={b.expected_kg} required /></Field><Field label="Lý do (bắt buộc)"><input className="o" name="reason" required maxLength={300} placeholder="Ví dụ: trời lạnh, rau chậm lớn" /></Field><div className="sm:col-span-2"><Submit>Lưu và kiểm tra lại đơn</Submit></div></ActionForm></section>}
      <section><h2 className="mb-2">Các lần dự báo</h2><div className="the overflow-x-auto"><table className="bang"><thead><tr><th>Ngày tính</th><th>Cách</th><th>Khoảng hái</th></tr></thead><tbody>{[...x.fc].sort((a, c) => c.made_on.localeCompare(a.made_on) || a.method.localeCompare(c.method)).slice(0, 15).map((f) => <tr key={f.id}><td>{ngay(f.made_on)}</td><td>{METHOD[f.method]}{f.is_chosen && <b> (đang dùng)</b>}</td><td>{ngay(f.harvest_from)}–{ngay(f.harvest_to)}</td></tr>)}</tbody></table></div></section>
      <section><h2 className="mb-2">Nhật ký của hộ</h2><LogList logs={x.logs} /></section></div>
  );
}
