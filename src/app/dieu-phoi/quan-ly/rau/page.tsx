import { saveCrop } from "@/app/hanh-dong";
import { getDb } from "@/data";
import type { Crop } from "@/data/types";
import { tien } from "@/domain/dates";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { CropPhoto } from "@/ui/photo";
import { PhotoInput } from "@/ui/photo-input";
import { Field, Title } from "@/ui/shell";
export const metadata = { title: "Loại rau và giá" };
function CropForm({ c }: { c?: Crop }) {
  const n = (label: string, name: string, v: number | undefined, note?: string, step: number | "any" = 1) => <Field label={label} note={note}><input className="o" name={name} type="number" inputMode="decimal" min={0} step={step} defaultValue={v} required /></Field>;
  return (
    <ActionForm action={saveCrop} hidden={c ? { id: c.id } : {}} reset={!c} className="grid gap-4 sm:grid-cols-2">
      <Field label="Tên rau"><input className="o" name="name" defaultValue={c?.name} required maxLength={60} /></Field>{n("Giá bán (đồng/kg)", "price", c?.price_per_kg, "Đơn đã đặt vẫn giữ giá cũ")}
      <div className="sm:col-span-2"><Field label="Tên gọi khác, cách nhau dấu phẩy" note="Để máy hiểu khi bà con nói hoặc nhập sổ cũ"><input className="o" name="aliases" defaultValue={c?.aliases.join(", ")} maxLength={300} /></Field></div><PhotoInput label={c?.photo_id ? "Đổi ảnh" : "Ảnh chụp thật"} /><Field label="Họ cây" note="Trồng liền hai vụ cùng họ dễ sâu bệnh"><input className="o" name="family" list="ho-cay" defaultValue={c?.family} required maxLength={60} /></Field>
      <fieldset className="sm:col-span-2"><legend className="nhan">Tháng gieo được</legend><div className="grid grid-cols-4 gap-2 sm:grid-cols-6">{Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <label key={m} className="chon justify-center px-2"><input type="checkbox" name="month" value={m} defaultChecked={c ? c.sow_months.includes(m) : true} />{m}</label>)}</div></fieldset>
      {n("Hái sớm nhất sau (ngày)", "days_min", c?.days_min)}{n("Hái muộn nhất sau (ngày)", "days_max", c?.days_max)}{n("Năng suất (kg/m²)", "yield", c?.yield_kg_m2, undefined, "any")}{n("Nhiệt độ gốc (°C)", "base_temp", c?.base_temp, "Dưới mức này cây gần như không lớn", "any")}{n("Tổng nhiệt thấp (GDD)", "gdd_min", c?.gdd_min, undefined, "any")}{n("Tổng nhiệt cao (GDD)", "gdd_max", c?.gdd_max, undefined, "any")}
      <label className="chon"><input type="checkbox" name="active" defaultChecked={c?.active ?? true} />Đang bán trên chợ</label><label className="chon"><input type="checkbox" name="assumed" defaultChecked={c?.is_assumed ?? true} />Số trồng trọt là giả định</label>
      <div className="sm:col-span-2"><Submit>{c ? "Lưu" : "Thêm loại rau"}</Submit></div></ActionForm>
  );
}
export default async function Page() {
  const u = await requireUser("coordinator"), crops = await getDb().read(u, (r) => r.list("crops")), families = [...new Set(crops.map((c) => c.family))];
  return <><Title note="Số ngày trồng, năng suất, tổng nhiệt đang là số giả định. Hỏi cán bộ kỹ thuật rồi sửa lại ở đây.">Loại rau và giá</Title><datalist id="ho-cay">{families.map((f) => <option key={f} value={f} />)}</datalist><ul className="grid gap-3">{crops.map((c) => <li key={c.id} className="the"><details><summary className="flex min-h-16 items-center gap-3"><CropPhoto id={c.id} photo={c.photo_id} className="size-16" /><span className="grid flex-1 gap-x-5 gap-y-1 sm:grid-cols-[1.2fr_1fr_1fr] sm:items-center"><span className="text-lg leading-snug font-semibold">{c.name}</span><span className="leading-snug"><span className="phu mr-2 text-sm sm:block">Giá bán</span><b className="font-semibold tabular-nums">{tien(c.price_per_kg)}/kg</b></span><span className="leading-snug"><span className="phu mr-2 text-sm sm:block">Trồng tới lúc hái</span><b className="font-semibold tabular-nums">{c.days_min}–{c.days_max} ngày</b>{c.is_assumed && <span className="phu text-sm"> giả định</span>}</span></span>{!c.active && <span className="chip chip-xam">Ngừng bán</span>}</summary><div className="mt-4 border-t border-vien pt-4"><CropForm c={c} /></div></details></li>)}</ul><details className="the mt-6"><summary className="flex min-h-11 items-center text-lg font-semibold">Thêm loại rau</summary><div className="mt-4"><CropForm /></div></details></>;
}
