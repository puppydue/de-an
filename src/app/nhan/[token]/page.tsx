import Link from "next/link";
import { notFound } from "next/navigation";
import { receiveOrder } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { ngay, soKg, ThuNgay } from "@/domain/dates";
import { ORDER_LABEL } from "@/domain/order-status";
import { getReceipt } from "@/services/market";
import { currentUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { DemoBar } from "@/ui/demo-bar";
import { Logo } from "@/ui/logo";
import { LuoiSo, type So } from "@/ui/o-so";
import { CropPhoto } from "@/ui/photo";
import { Empty } from "@/ui/shell";
export const metadata = { title: "Nguồn gốc rau", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const x = await getReceipt(getDb(), (await params).token), u = await currentUser();
  if (!x) notFound();
  const owner = u?.household_id === x.householdId && u.role === "household", may = owner || u?.role === "coordinator";
  return (
    <><DemoBar /><header className="border-b border-vien bg-white"><div className="mx-auto flex h-16 max-w-2xl items-center px-4"><Link href="/" aria-label="Chợ Luống, về trang chủ"><Logo /></Link></div></header>
      <main className="mx-auto grid max-w-2xl gap-5 px-4 py-6"><div><h1>Giỏ rau này từ đâu?</h1><LuoiSo className="mt-4" so={[["Mã đơn", x.orderId], ["Ngày giao", ThuNgay(x.round.deliver_on)], ["Trạng thái", ORDER_LABEL[x.status]]]} /></div>
        {x.status === "delivering" && (may ? <ActionForm action={receiveOrder} hidden={{ id: x.orderId }}><Submit>{owner ? "Tôi đã nhận rau" : "Xác nhận đã giao"}</Submit></ActionForm> : <p className="the">Đăng nhập bằng tài khoản đã đặt đơn này để xác nhận đã nhận. <Link className="lien" href="/">Đăng nhập</Link></p>)}
        {x.status === "delivered" && owner && <Link className="nut" href={`/cho/don/${x.orderId}`}>Đánh giá và đặt lại</Link>}
        {x.lines.length ? <ul className="grid gap-3">{x.lines.map((l) => <li key={l.id} className="the-so"><div className="flex items-center gap-4"><CropPhoto id={l.cropId} photo={l.photo} className="size-18" /><div className="flex-1"><h2>{l.crop}</h2><p className="phu">{l.farmer}, {l.cooperative}</p></div><b className="text-xl tabular-nums">{soKg(l.kg)}</b></div><LuoiSo className="mt-4" so={[["Ngày gieo", ngay(l.sownOn)], [l.harvested ? "Đã hái" : "Sẽ hái", ngay(l.harvestOn)], ["Phun thuốc", l.sprays.length ? `${l.sprays.length} lần` : "Chưa ghi lần nào"], ...(l.quarantineUntil ? [["Hết cách ly", ngay(l.quarantineUntil), "la"] as So] : [])]} />{l.sprays.length > 0 && <ul className="mt-3 divide-y divide-vien">{l.sprays.map((s) => <li key={s.on + s.name} className="flex justify-between gap-4 py-2"><span>{s.name}<span className="phu block text-sm">Phun ngày {ngay(s.on)}</span></span><span className="text-right">Cách ly<b className="block font-semibold">{s.days} ngày</b></span></li>)}</ul>}<p className="phu mt-3 text-sm">Theo nhật ký nông hộ tự ghi.</p></li>)}</ul> : <Empty>Đơn chưa được khớp với HTX nên chưa biết rau từ luống nào.</Empty>}</main></>
  );
}
