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
import { Empty, Field, Title } from "@/ui/shell";
export const metadata = { title: "Cứu rau" };
export default async function Page() {
  const u = await requireUser("manager"), db = getDb(), today = vnDate(await db.now()), x = await db.read(u, async (r) => ({ k: await farmBook(r), contacts: await r.list("contacts"), shelf: await shelves(r), coop: (await r.get("cooperatives", u.cooperative_id!))! }));
  const rows = (await db.system((r) => rescueList(r, today))).filter((l) => l.batch.cooperative_id === u.cooperative_id && l.stage !== "none"), price = (id: string) => x.k.crops.find((c) => c.id === id)!.price_per_kg;
  const say = `Chào anh chị, ${x.coop.name} sắp hái: ${rows.map((l) => `${soKg(l.kg)} ${x.k.cropName(l.batch.crop_id).toLowerCase()} (hái ${thuNgay(l.harvestOn)}, giá chợ ${tien(price(l.batch.crop_id))}/kg)`).join("; ")}. Anh chị cần thì nhắn lại số kg, HTX giữ phần và hái đúng số đó.${x.coop.phone ? ` Điện thoại ${x.coop.phone}.` : ""}`;
  return (
    <><Title note="Rau trong 7 ngày tới chưa có người đặt.">Cứu rau</Title>
      {!rows.length && <Empty>Không có rau dư nào trong 7 ngày tới.</Empty>}
      <div className="grid gap-4 md:grid-cols-2">{rows.map((l) => <article key={l.batch.id} className="the"><div className="flex items-center gap-3"><CropPhoto id={l.batch.crop_id} className="size-16" /><div><h3>{soKg(l.kg)} {x.k.cropName(l.batch.crop_id).toLowerCase()}</h3><p className="phu">{x.k.farmerName(l.batch.farmer_id)}, hái {ngay(l.harvestOn)}. Để trên luống được tới {ngay(lastDayOnBed(l.harvestOn, x.shelf(u.cooperative_id!, l.batch.crop_id).keepDays))}</p></div></div><p className={`chip mt-2 ${l.stage === "call" || l.stage === "decide" ? "chip-ot" : "chip-nghe"}`}>{RESCUE_LABEL[l.stage]}</p>
        {l.stage === "decide" && <ActionForm action={decideLeftover} hidden={{ batch: l.batch.id }} className="mt-3 grid gap-3"><Field label="Phần này làm gì?"><select className="o" name="decision">{Object.entries(DECISIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field><Field label="Số kg"><input className="o" type="number" name="kg" min={0.1} max={l.kg} step="any" defaultValue={l.kg} /></Field><Field label="Người nhận" note="Bán sỉ thì cần ghi"><input className="o" name="buyer" maxLength={120} /></Field><Submit>Ghi quyết định</Submit></ActionForm>}</article>)}</div>
      {rows.length > 0 && <section className="the mt-6"><h2>Tin nhắn cho quán ăn, bếp ăn</h2><p className="mt-2 rounded-xl bg-nen p-3.5">{say}</p><CopyButton text={say} label="Chép tin này" /><p className="phu">Dán vào Zalo hoặc tin nhắn. Web không tự gửi thay bạn.</p></section>}
      <h2 className="mt-8 mb-2">Gọi cho ai?</h2><ContactList list={x.contacts.filter((c) => c.kind !== "supplier")} /><ContactForm /></>
  );
}
