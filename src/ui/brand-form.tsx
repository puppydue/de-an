import { saveBrand } from "@/app/hanh-dong";
import type { Cooperative } from "@/data/types";
import { ThaAnh } from "./doc-anh";
import { ActionForm, Submit } from "./form";
import { LogoHtx } from "./logo-htx";
import { Photo } from "./photo";
import { Field } from "./shell";
/** Logo và giấy chứng nhận do HTX tự tải lên. Chợ không vẽ logo thay, không tự ghi giấy. */
export const BrandForm = ({ c, today }: { c: Cooperative; today: string }) => (
  <ActionForm key={JSON.stringify([c.logo_id, c.cert])} action={saveBrand} hidden={{ id: c.id }} className="grid gap-7">
    <div className="grid gap-4 sm:grid-cols-[220px_minmax(0,1fr)] sm:items-center"><ThaAnh name="logo" title={c.logo_id ? "Đổi logo" : "Tải logo HTX"} hint="Ảnh vuông, nền trắng là đẹp nhất" /><div className="flex items-center gap-4"><LogoHtx name={c.name} photo={c.logo_id} className="size-20" /><p className="phu text-[15px]">{c.logo_id ? "Logo đang hiện trên website và tem." : "Chưa có logo nên website đang để chữ cái đầu. Chợ không vẽ logo thay cho HTX."}</p></div>{c.logo_id && <label className="chon sm:col-span-2"><input type="checkbox" name="dropLogo" />Gỡ logo đang dùng</label>}</div>
    <fieldset className="grid gap-4 border-t border-vien pt-6 sm:grid-cols-2"><legend className="sr-only">Giấy chứng nhận</legend><h3 className="sm:col-span-2">Giấy chứng nhận</h3>{c.cert?.until && c.cert.until < today && <p className="chip chip-ot sm:col-span-2">Giấy đã hết hạn, website không hiện nữa</p>}<Field label="Nơi cấp"><input className="o" name="issuer" defaultValue={c.cert?.issuer} maxLength={120} placeholder="Ghi đúng như trên giấy" /></Field><Field label="Số giấy"><input className="o" name="number" defaultValue={c.cert?.number} maxLength={60} /></Field><Field label="Có hạn tới ngày"><input className="o" name="until" type="date" defaultValue={c.cert?.until ?? ""} /></Field><div className="sm:row-span-2"><ThaAnh name="photo" title={c.cert?.photo ? "Đổi ảnh giấy" : "Chụp tờ giấy chứng nhận"} hint="Khách bấm vào xem được, nên chụp rõ chữ" /></div>{c.cert?.photo && <div><Photo id="giay" photo={c.cert.photo} alt="Giấy chứng nhận đang hiện" className="aspect-[3/4] w-32 rounded-xl ring-1 ring-vien" sizes="140px" /><label className="chon mt-3"><input type="checkbox" name="dropCert" />Gỡ giấy này</label></div>}</fieldset>
    <Submit className="nut w-full sm:w-auto sm:justify-self-start">Lưu logo và giấy tờ</Submit></ActionForm>
);
