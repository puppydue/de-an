import { DoorOpen, MapPin, MapPinPlus, Phone, Trash2, UserRound } from "lucide-react";
import Link from "next/link";
import { addAddress, dropAddress, saveGate, saveHousehold } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { hoaDau } from "@/domain/dates";
import { requireUser } from "@/services/session";
import { DISTRICTS } from "@/services/people";
import { AddressFields } from "@/ui/dia-chi";
import { ThaAnh } from "@/ui/doc-anh";
import { ActionForm, Submit } from "@/ui/form";
import { GhimNha } from "@/ui/ghim-nha";
import { OHinh } from "@/ui/o-hinh";
import { Photo } from "@/ui/photo";
import { Field, Title } from "@/ui/shell";
export const metadata = { title: "Nhà mình" };
const TASTES = ["canh", "xào", "luộc", "thanh đạm", "đậm đà", "chay", "lẩu", "gỏi", "chua"], AVOID = ["tôm", "cua", "cá", "trứng", "đậu phộng", "đậu nành", "bột mì"];
export default async function Page() {
  const u = await requireUser("household"), h = (await getDb().read(u, (r) => r.get("households", u.household_id!)))!;
  const box = (name: string, v: string, on: boolean) => <label key={v} className="kieu flex cursor-pointer items-center has-checked:bg-la has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-la"><input type="checkbox" className="sr-only" name={name} value={v} defaultChecked={on} />{hoaDau(v)}</label>;
  return (
    <><Title note="Chỉ nhà bạn, người giao rau và chợ thấy.">{h.name}</Title>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <ActionForm action={saveHousehold} className="grid gap-6">
          <section className="the-so"><h2>Nhận rau ở đâu</h2><div className="mt-4 grid gap-4 sm:grid-cols-2"><OHinh Icon={UserRound} label="Tên nhà mình"><input className="o" name="name" defaultValue={h.name} required maxLength={80} autoComplete="name" /></OHinh><OHinh Icon={Phone} label="Số điện thoại người nhận"><input className="o" name="phone" type="tel" inputMode="tel" defaultValue={h.phone ?? ""} required autoComplete="tel" /></OHinh><OHinh Icon={MapPin} label="Khu vực"><select className="o" name="district" defaultValue={h.district}>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></OHinh><OHinh Icon={MapPin} label="Địa chỉ" note="Số nhà, tên đường, phường"><input className="o" name="address" defaultValue={h.address ?? ""} required minLength={5} maxLength={200} autoComplete="street-address" /></OHinh><div className="sm:col-span-2"><Field label="Dặn người giao (không bắt buộc)"><input className="o" name="note" defaultValue={h.delivery_note ?? ""} maxLength={200} placeholder="Gửi bác bảo vệ, gọi trước 10 phút" /></Field></div></div></section>
          <section className="the-so"><h2>Bữa ăn nhà mình</h2><p className="phu mt-1">Dùng để tính số rau và chọn món.</p><div className="mt-4 grid grid-cols-2 gap-4"><Field label="Số người ăn"><input className="o" type="number" name="size" min={1} max={20} defaultValue={h.size} required /></Field><Field label="Số bữa nấu mỗi tuần"><input className="o" type="number" name="meals" min={1} max={21} defaultValue={h.meals_per_week} required /></Field></div>
            <fieldset className="mt-5"><legend className="nhan">Hay ăn món gì</legend><div className="flex flex-wrap gap-2">{TASTES.map((t) => box("taste", t, h.tastes.includes(t)))}</div></fieldset><fieldset className="mt-5"><legend className="nhan">Dị ứng hoặc không ăn</legend><div className="flex flex-wrap gap-2">{AVOID.map((t) => box("avoid", t, h.avoid.includes(t)))}</div><div className="mt-3"><Field label="Thứ khác, cách nhau dấu phẩy" note="Món có những thứ này bị loại bằng luật, không giao cho AI."><input className="o" name="avoidMore" defaultValue={h.avoid.filter((a) => !AVOID.includes(a)).join(", ")} /></Field></div></fieldset>
            <label className="chon mt-5 items-start"><input className="mt-1" type="checkbox" name="messages" defaultChecked={h.accepts_messages} /><span>Cho chợ gửi gợi ý món và tin cứu rau<span className="phu block font-normal">Không chọn thì chỉ nhận tin về đơn của bạn</span></span></label></section>
          <Submit>Lưu</Submit>
        </ActionForm>
        <div className="grid gap-6">
          <GhimNha co={h.lat !== null} />
          <section className="the-so"><h2 className="flex items-center gap-2"><DoorOpen className="size-6 text-la" aria-hidden="true" />Ảnh cổng nhà</h2><p className="phu mt-1 text-sm">Người giao chỉ thấy ảnh khi đang giao đơn của bạn.</p>{h.gate_photo ? <><Photo id="cong" photo={h.gate_photo} className="mt-3 aspect-[4/3] w-full rounded-2xl" sizes="340px" /><ActionForm action={saveGate} confirm="Gỡ ảnh cổng nhà?"><Submit className="lien-nho">Gỡ ảnh</Submit></ActionForm></> : <ActionForm action={saveGate} className="mt-3 grid gap-3"><ThaAnh name="photo" title="Chụp cổng nhà" hint="Thấy rõ số nhà là tốt nhất" hinh="cong" /><Submit className="nut nut-vien">Lưu ảnh</Submit></ActionForm>}</section>
          <section className="the-so"><h2>Sổ địa chỉ</h2>{h.addresses.length > 0 && <ul className="mt-2 divide-y divide-vien">{h.addresses.map((a) => <li key={a.label} className="flex items-start gap-3 py-3"><MapPin className="mt-0.5 size-5 shrink-0 text-la" aria-hidden="true" /><span className="flex-1"><b>{a.label}</b><span className="phu block text-sm">{a.name}, {a.phone}. {a.address}, {a.district}</span></span><ActionForm action={dropAddress} hidden={{ label: a.label }} confirm={`Bỏ địa chỉ "${a.label}"?`}><Submit className="grid size-11 place-items-center rounded-full text-mo hover:bg-[#fbe6e4] hover:text-ot"><Trash2 className="size-5" aria-hidden="true" /><span className="sr-only">Bỏ {a.label}</span></Submit></ActionForm></li>)}</ul>}
            {h.addresses.length < 5 && <details className="mt-1"><summary className="lien-nho"><MapPinPlus className="size-5" aria-hidden="true" />Thêm nơi nhận khác</summary><ActionForm action={addAddress} reset className="mt-3 grid gap-4"><AddressFields districts={DISTRICTS} /><Submit className="nut nut-vien">Lưu địa chỉ</Submit></ActionForm></details>}</section>
          <Link className="nut nut-vien" href="/tai-khoan#email">Nhận tin qua email</Link>
        </div>
      </div></>
  );
}
