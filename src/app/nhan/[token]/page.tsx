import Link from "next/link";
import { notFound } from "next/navigation";
import { receiveOrder } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { ngay, soKg, thuNgay } from "@/domain/dates";
import { ORDER_LABEL } from "@/domain/order-status";
import { getReceipt } from "@/services/market";
import { currentUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { DemoBar } from "@/ui/demo-bar";
import { Logo } from "@/ui/logo";
import { Empty } from "@/ui/shell";
export const metadata = { title: "Nguồn gốc rau", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const x = await getReceipt(getDb(), (await params).token), u = await currentUser();
  if (!x) notFound();
  const owner = u?.household_id === x.householdId && u.role === "household", may = owner || u?.role === "coordinator";
  return (
    <><DemoBar /><header className="border-b border-vien bg-white"><div className="mx-auto flex h-16 max-w-2xl items-center px-4"><Link href="/" aria-label="Chợ Luống, về trang chủ"><Logo /></Link></div></header>
      <main className="mx-auto grid max-w-2xl gap-5 px-4 py-6"><div><h1>Giỏ rau này từ đâu?</h1><p className="phu">Đơn {x.orderId}, {x.round.name}, giao {thuNgay(x.round.deliver_on)}. {ORDER_LABEL[x.status]}.</p></div>
        {x.status === "delivering" && (may ? <ActionForm action={receiveOrder} hidden={{ id: x.orderId }}><Submit>{owner ? "Tôi đã nhận rau" : "Xác nhận đã giao"}</Submit></ActionForm> : <p className="the">Đăng nhập bằng tài khoản đã đặt đơn này để xác nhận đã nhận. <Link className="font-semibold underline" href="/">Đăng nhập</Link></p>)}
        {x.status === "delivered" && owner && <Link className="nut" href={`/cho/don/${x.orderId}`}>Đánh giá và đặt lại</Link>}
        {x.lines.length ? <ul className="grid gap-3">{x.lines.map((l) => <li key={l.id} className="the"><h2>{soKg(l.kg)} {l.crop.toLowerCase()}</h2><p className="font-semibold">{l.farmer}, {l.cooperative}</p><p>Gieo {ngay(l.sownOn)}, {l.harvested ? "hái" : "sẽ hái"} {ngay(l.harvestOn)}.</p><p>{l.sprays.length ? <>Đã phun: {l.sprays.map((s) => `${s.name} ngày ${ngay(s.on)}, cách ly ${s.days} ngày`).join("; ")}. Hết cách ly {ngay(l.quarantineUntil!)}.</> : "Không ghi nhận lần phun thuốc nào."}</p><p className="phu mt-1">Theo nhật ký nông hộ tự ghi.</p></li>)}</ul> : <Empty>Đơn chưa được khớp với HTX nên chưa biết rau từ luống nào.</Empty>}</main></>
  );
}
