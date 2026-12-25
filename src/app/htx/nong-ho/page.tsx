import { saveCoopPhoto } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { requireUser } from "@/services/session";
import { CoopForm } from "@/ui/coop-form";
import { Farmers, loadFarmers } from "@/ui/farmers";
import { ThaAnh } from "@/ui/doc-anh";
import { ActionForm, Submit } from "@/ui/form";
import { Photo } from "@/ui/photo";
import { Title } from "@/ui/shell";
export const metadata = { title: "Nông hộ, luống" };
export default async function Page() {
  const u = await requireUser("manager"), db = getDb(), id = u.cooperative_id!, x = await db.system(async (r) => ({ c: (await r.get("cooperatives", id))!, farmers: await loadFarmers(r, id) }));
  return <><Title note="Thêm nông hộ, khai luống, cấp mật khẩu cho người của HTX mình.">Nông hộ và luống</Title><Farmers list={x.farmers} coop={id} real={db.mode === "that"} /><section className="the-so mt-7"><h2>Ảnh vườn trên trang bán</h2><p className="phu mt-1 mb-4">Khách xem từng loại rau sẽ thấy ảnh này cạnh tên HTX.</p><div className="grid gap-4 sm:grid-cols-2">{x.c.photo_id && <div><Photo id={id} photo={x.c.photo_id} className="aspect-[4/3] w-full rounded-2xl" sizes="400px" /><ActionForm action={saveCoopPhoto} hidden={{ id }} confirm="Gỡ ảnh vườn?"><Submit className="lien-nho">Gỡ ảnh</Submit></ActionForm></div>}<ActionForm action={saveCoopPhoto} hidden={{ id }} reset className="grid content-start gap-3"><ThaAnh name="photo" title={x.c.photo_id ? "Đổi ảnh khác" : "Chọn ảnh vườn"} hint="Ảnh ngang, chụp ban ngày, xin phép người có trong ảnh" hinh="vuon" /><Submit className="nut nut-vien">Lưu ảnh</Submit></ActionForm></div></section><section className="the-so mt-5"><h2 className="mb-3">Thông tin HTX</h2><CoopForm c={x.c} /></section></>;
}
