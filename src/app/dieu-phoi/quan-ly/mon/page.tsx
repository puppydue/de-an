import { saveDish } from "@/app/hanh-dong";
import { getDb } from "@/data";
import type { Crop, Dish, DishIngredient } from "@/data/types";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { Photo } from "@/ui/photo";
import { PhotoInput } from "@/ui/photo-input";
import { Field, Title } from "@/ui/shell";
export const metadata = { title: "Kho món" };
function DishForm({ d, ing, crops }: { d?: Dish; ing: DishIngredient[]; crops: Crop[] }) {
  const main = ing.find((i) => !i.substitute_for), text = (label: string, name: string, v?: string, note?: string, required = false) => <Field label={label} note={note}><input className="o" name={name} defaultValue={v} required={required} maxLength={300} /></Field>;
  return (
    <ActionForm action={saveDish} hidden={d ? { id: d.id } : {}} reset={!d} className="grid gap-4 sm:grid-cols-2">
      {text("Tên món", "name", d?.name, undefined, true)}{text("Kiểu món", "tags", d?.tags.join(", "), "Ví dụ: canh, thanh đạm", true)}
      <div className="sm:col-span-2">{text("Câu giới thiệu", "intro", d?.intro, "Tả mùi vị, cách ăn. Không viết rau chữa bệnh.", true)}</div>
      <Field label="Rau chính"><select className="o" name="crop" defaultValue={main?.crop_id}>{crops.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field><Field label="Số gam rau mỗi người"><input className="o" name="grams" type="number" inputMode="numeric" min={10} max={1000} defaultValue={main?.grams_per_person ?? 150} required /></Field>
      <fieldset className="sm:col-span-2"><legend className="nhan">Rau thay được khi thiếu</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{crops.map((c) => <label key={c.id} className="chon"><input type="checkbox" name="sub" value={c.id} defaultChecked={ing.some((i) => i.crop_id === c.id && i.substitute_for)} />{c.name}</label>)}</div></fieldset>
      {text("Thứ dễ gây dị ứng", "allergens", d?.allergens.join(", "), "Ví dụ: tôm, trứng. Ghi thiếu là nguy hiểm cho khách.")}{text("Khách tự chuẩn bị", "self_prep", d?.self_prep.join(", "), "Ví dụ: thịt bằm, hành lá")}
      <PhotoInput label={d?.photo_id ? "Đổi ảnh" : "Ảnh chụp thật"} /><label className="chon self-end"><input type="checkbox" name="approved" defaultChecked={d?.approved ?? false} />Đã duyệt, được gợi ý cho khách</label>
      <div className="sm:col-span-2"><Submit>{d ? "Lưu" : "Thêm món"}</Submit></div></ActionForm>
  );
}
export default async function Page() {
  const u = await requireUser("coordinator"), x = await getDb().read(u, async (r) => ({ dishes: await r.list("dishes"), ing: await r.list("dish_ingredients"), crops: await r.list("crops", { active: true }) }));
  return <><Title note="AI chỉ được gợi ý món đã duyệt trong kho này.">Kho món</Title><ul className="grid items-start gap-3 lg:grid-cols-2 [&>:has([open])]:col-span-full">{[...x.dishes].sort((a, b) => Number(a.approved) - Number(b.approved) || a.name.localeCompare(b.name, "vi")).map((d) => { const ing = x.ing.filter((i) => i.dish_id === d.id); return <li key={d.id} className="the"><details><summary className="flex min-h-16 items-center gap-3"><Photo id={d.id} photo={d.photo_id} fallback={ing[0]?.crop_id} decorative className="size-16 shrink-0 rounded-xl" /><span className="flex-1"><span className="block font-semibold">{d.name}</span><span className="phu">{d.tags.join(", ")}</span></span>{!d.approved && <span className="chip chip-nghe">Chưa duyệt</span>}</summary><div className="mt-4 border-t border-vien pt-4"><DishForm d={d} ing={ing} crops={x.crops} /></div></details></li>; })}</ul><details className="the mt-6"><summary className="flex min-h-11 items-center text-lg font-semibold">Thêm món</summary><div className="mt-4"><DishForm ing={[]} crops={x.crops} /></div></details></>;
}
