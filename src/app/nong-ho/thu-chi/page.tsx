import { addFinance } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { ngay, soKg, tien } from "@/domain/dates";
import { floorPrice } from "@/domain/price";
import { farmBook } from "@/services/farm";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { LuoiSo } from "@/ui/o-so";
import { Empty, Field, Title } from "@/ui/shell";
export const metadata = { title: "Thu chi" };
export default async function Page() {
  const u = await requireUser("farmer"), [k, rows, coop] = await getDb().read(u, async (r) => [await farmBook(r), await r.list("finance_entries"), await r.get("cooperatives", u.cooperative_id!)] as const);
  const name = (id: string) => { const b = k.batches.find((x) => x.id === id); return b ? `${k.cropName(b.crop_id)}, ${k.plotName(b.plot_id)}, gieo ${ngay(b.sown_on)}` : id; }, sum = (xs: typeof rows, kind: string) => xs.filter((x) => x.kind === kind).reduce((s, x) => s + x.amount, 0);
  return (
    <><Title>Thu chi theo lứa</Title>
      {k.batches.length > 0 && <ActionForm action={addFinance} reset className="the mb-6 grid gap-4 sm:grid-cols-2">
        <fieldset className="grid grid-cols-2 gap-2 sm:col-span-2"><legend className="sr-only">Loại khoản</legend><label className="chon"><input type="radio" name="kind" value="expense" defaultChecked />Khoản chi</label><label className="chon"><input type="radio" name="kind" value="income" />Khoản thu</label></fieldset>
        <Field label="Số tiền (đồng)"><input className="o" name="amount" type="number" inputMode="numeric" min={1} required /></Field><Field label="Mua hoặc bán gì"><input className="o" name="title" required maxLength={120} /></Field>
        <div className="sm:col-span-2"><Field label="Của lứa nào"><select className="o" name="batch">{[...k.batches].sort((a, b) => b.sown_on.localeCompare(a.sown_on)).map((b) => <option key={b.id} value={b.id}>{name(b.id)}</option>)}</select></Field></div>
        <div className="sm:col-span-2"><Submit>Lưu khoản này</Submit></div>
      </ActionForm>}
      {!rows.length && <Empty>Chưa có khoản nào.</Empty>}
      <div className="grid gap-4 md:grid-cols-2">{k.batches.map((b) => { const xs = rows.filter((x) => x.batch_id === b.id), left = sum(xs, "income") - sum(xs, "expense"), floor = floorPrice(sum(xs, "expense"), b.actual_kg ?? b.expected_kg, b.actual_kg === null ? coop?.loss_rate ?? 0 : 0), price = k.crops.find((c) => c.id === b.crop_id)!.price_per_kg; return xs.length ? <section key={b.id} className="the-so"><h3>{name(b.id)}</h3><LuoiSo className="mt-3" so={[["Thu", tien(sum(xs, "income"))], ["Chi", tien(sum(xs, "expense"))], [left < 0 ? "Đang âm" : "Còn lời", tien(Math.abs(left)), left < 0 ? "ot" : "la"]]} />{floor && <><h4 className="mt-5 font-semibold">Bán giá nào thì không lỗ?</h4><LuoiSo className="mt-2" so={[["Thấp nhất nên bán", `${tien(floor.perKg)}/kg`, price < floor.perKg ? "ot" : "la"], ["Chợ đang bán", `${tien(price)}/kg`], [b.actual_kg === null ? "Rau dự kiến" : "Rau đã hái", soKg(floor.kg)]]} />{(b.actual_kg === null || price < floor.perKg) && <p className={`mt-2 text-[15px] ${price < floor.perKg ? "text-ot" : "text-mo"}`}>{price < floor.perKg ? "Giá chợ thấp hơn tiền đã chi. Hãy báo HTX." : `Rau dự kiến đã trừ hao ${Math.round((coop?.loss_rate ?? 0) * 100)}%.`}</p>}</>}<ul className="mt-4 divide-y divide-vien">{xs.map((x) => <li key={x.id} className="flex gap-3 py-2"><span className="w-12">{ngay(x.happened_on)}</span><span className="flex-1">{x.title}</span><span className="so">{x.kind === "income" ? "+" : "−"}{tien(x.amount)}</span></li>)}</ul></section> : null; })}</div></>
  );
}
