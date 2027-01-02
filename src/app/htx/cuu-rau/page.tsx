import { decideLeftover } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { ngay, soKg, thuNgay, tien, vnDate } from "@/domain/dates";
import { RESCUE_LABEL } from "@/domain/rescue";
import { lastDayOnBed } from "@/domain/perish";
import { shelves } from "@/services/coop-crops";
import { farmBook } from "@/services/farm";
import { DECISIONS, rescueList } from "@/services/rescue";
import { requireUser } from "@/services/session";
import { ContactForm, ContactList } from "@/ui/contacts";
import { CropPhoto } from "@/ui/photo";
import { ActionForm, Submit } from "@/ui/form";
import { CopyButton } from "@/ui/refresh";
import { LuoiSo } from "@/ui/o-so";
import { Empty, Field, Title } from "@/ui/shell";
export const metadata = { title: "Cứu rau" };
export default async function Page() {
  const u = await requireUser("manager"), db = getDb(), today = vnDate(await db.now()), x = await db.read(u, async (r) => ({ k: await farmBook(r), contacts: await r.list("contacts"), shelf: await shelves(r), coop: (await r.get("cooperatives", u.cooperative_id!))! }));
  const rows = (await db.system((r) => rescueList(r, today))).filter((l) => l.batch.cooperative_id === u.cooperative_id && l.stage !== "none"), price = (id: string) => x.k.crops.find((c) => c.id === id)!.price_per_kg;
  const say = `Chào anh chị, ${x.coop.name} sắp hái:\n${rows.map((l) => `• ${x.k.cropName(l.batch.crop_id)}: ${soKg(l.kg)}, hái ${thuNgay(l.harvestOn)}, ${tien(price(l.batch.crop_id))}/kg`).join("\n")}\nAnh chị cần thì nhắn lại số kg, HTX giữ phần và hái đúng số đó.${x.coop.phone ? ` Điện thoại ${x.coop.phone}.` : ""}`;
  return (
    <div className="khoi-trang"><Title note="Rau trong 7 ngày tới chưa có người đặt.">Cứu rau</Title>
      {!rows.length && <Empty>Không có rau dư nào trong 7 ngày tới.</Empty>}
      <div className="grid gap-4 md:grid-cols-2">{rows.map((l) => <article key={l.batch.id} className="the-so"><div className="flex items-start gap-3"><CropPhoto id={l.batch.crop_id} photo={x.k.cropPhoto(l.batch.crop_id)} className="size-16" /><div className="flex-1"><h3>{x.k.cropName(l.batch.crop_id)}</h3><p className="phu">{x.k.farmerName(l.batch.farmer_id)}</p></div></div><p className={`chip mt-3 ${l.stage === "call" || l.stage === "decide" ? "chip-ot" : "chip-nghe"}`}>{RESCUE_LABEL[l.stage]}</p><LuoiSo className="mt-3" so={[["Chưa ai đặt", soKg(l.kg), "ot"], ["Ngày hái", ngay(l.harvestOn)], ["Để trên luống tới", ngay(lastDayOnBed(l.harvestOn, x.shelf(u.cooperative_id!, l.batch.crop_id).keepDays))]]} />
        {l.stage === "decide" && <ActionForm action={decideLeftover} hidden={{ batch: l.batch.id }} className="mt-3 grid gap-3"><Field label="Phần này làm gì?"><select className="o" name="decision">{Object.entries(DECISIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field><Field label="Số kg"><input className="o" type="number" name="kg" min={0.1} max={l.kg} step="any" defaultValue={l.kg} /></Field><Field label="Người nhận" note="Bán sỉ thì cần ghi"><input className="o" name="buyer" maxLength={120} /></Field><Submit>Ghi quyết định</Submit></ActionForm>}</article>)}</div>
      {rows.length > 0 && <section className="the-so"><h2>Tin nhắn cho quán ăn, bếp ăn</h2><p className="phu mt-1">Máy soạn sẵn. Chép rồi dán vào Zalo, web không tự gửi thay bạn.</p><div className="mt-4 rounded-2xl bg-nen p-4 sm:p-5"><p className="whitespace-pre-line leading-relaxed">{say}</p><div className="mt-4 border-t border-vien pt-4"><CopyButton text={say} label="Chép tin này" /></div></div></section>}
      <section><h2 className="mb-3">Gọi cho ai?</h2><ContactList list={x.contacts.filter((c) => c.kind !== "supplier")} /><ContactForm /></section></div>
  );
}
