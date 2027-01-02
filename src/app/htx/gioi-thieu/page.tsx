import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { saveCoopPhoto } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { todayOf } from "@/services/issues";
import { requireUser } from "@/services/session";
import { BrandForm } from "@/ui/brand-form";
import { CoopForm } from "@/ui/coop-form";
import { ThaAnh } from "@/ui/doc-anh";
import { ActionForm, Submit } from "@/ui/form";
import { Photo } from "@/ui/photo";
import { Title } from "@/ui/shell";
export const metadata = { title: "Trang HTX, giấy tờ" };
export default async function Page() {
  const u = await requireUser("manager"), db = getDb(), id = u.cooperative_id!, today = await todayOf(db), c = (await db.system((r) => r.get("cooperatives", id)))!;
  return (
    <div className="grid gap-5"><Title note="Khách thấy những thứ này khi xem rau của HTX.">Trang HTX, giấy tờ</Title><Link href="/hop-tac-xa" className="lien-nho -mt-4 justify-self-start"><ExternalLink className="size-4.5" aria-hidden="true" />Xem như khách</Link>
      <section className="the-so"><h2 className="mb-4">Logo và chứng nhận</h2><BrandForm c={c} today={today} /></section>
      <section className="the-so"><h2 className="mb-4">Ảnh vườn</h2><div className="grid gap-4 sm:grid-cols-2">{c.photo_id && <div><Photo id={id} photo={c.photo_id} className="aspect-[4/3] w-full rounded-2xl" sizes="400px" /><ActionForm action={saveCoopPhoto} hidden={{ id }} confirm="Gỡ ảnh vườn?"><Submit className="lien-nho">Gỡ ảnh</Submit></ActionForm></div>}<ActionForm action={saveCoopPhoto} hidden={{ id }} reset className="grid content-start gap-3"><ThaAnh name="photo" title={c.photo_id ? "Đổi ảnh khác" : "Chọn ảnh vườn"} hint="Ảnh ngang, chụp ban ngày, xin phép người có trong ảnh" hinh="vuon" /><Submit className="nut nut-vien">Lưu ảnh</Submit></ActionForm></div></section>
      <section className="the-so"><h2 className="mb-4">Thông tin liên hệ và cách bán</h2><CoopForm c={c} /></section></div>
  );
}
