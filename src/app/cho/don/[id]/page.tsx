import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelOrder, chooseIssue, openComplaint, saveRefundAccount } from "@/app/hanh-dong";
import { GIA_DINH } from "@/config/gia-dinh";
import { getDb } from "@/data";
import { bankName, memoOf } from "@/domain/bank";
import { gioNgay, soKg, thuNgay, ThuNgay, tien } from "@/domain/dates";
import { canCustomerCancel } from "@/domain/order-status";
import { vietQr } from "@/domain/vietqr";
import { COMPLAINT_LABEL } from "@/services/complaints";
import { nameMaps } from "@/services/core";
import { orderDue } from "@/services/market";
import { trackOrder } from "@/services/delivery";
import { requireUser } from "@/services/session";
import { getSettings } from "@/services/settings";
import { orderTimes } from "@/services/shop";
import { DanhGia } from "@/ui/danh-gia";
import { TheoDoi } from "@/ui/theo-doi";
import { ThaAnh } from "@/ui/doc-anh";
import { ActionForm, Submit } from "@/ui/form";
import { CropPhoto, Photo } from "@/ui/photo";
import { OrderSteps, StatusChip } from "@/ui/order-steps";
import { Title } from "@/ui/shell";
import { Qr } from "@/ui/qr";
import { AutoRefresh, CopyButton } from "@/ui/refresh";
export const metadata = { title: "Chi tiết đơn" };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ moi?: string }> }) {
  const { id } = await params, { moi } = await searchParams, u = await requireUser("household"), db = getDb(), now = await db.now();
  const x = await db.read(u, async (r) => { const o = await r.get("preorders", id); return o && { o, items: await r.list("preorder_items", { preorder_id: id }), round: (await r.get("sale_rounds", o.round_id))!, issues: await r.list("order_issues", { preorder_id: id }), review: (await r.list("reviews", { preorder_id: id }))[0], dishes: await r.list("dishes"), crops: await r.list("crops"), home: await r.get("households", u.household_id!), complaints: await r.list("complaints", { preorder_id: id }), names: await nameMaps(r) }; });
  if (!x) notFound();
  const { o, items, round, names } = x, total = orderDue(o, items), { bank } = await db.system(getSettings), missing = total - o.paid_amount, memo = memoOf(o.id), mayComplain = o.status === "delivering" || (o.status === "delivered" && !!o.delivered_at && now.getTime() - Date.parse(o.delivered_at) < GIA_DINH.complaintDays * 86400000);
  const times = await orderTimes(db, u, id), track = await trackOrder(db, u, id), photo = (c: string) => x.crops.find((y) => y.id === c)?.photo_id ?? null, plan = { locked: gioNgay(round.lock_at), harvesting: ThuNgay(round.harvest_on), delivered: ThuNgay(round.deliver_on) };
  return (
    <div className="grid gap-5">
      <div>{moi && <p role="status" className="hien-ra mb-4 rounded-2xl bg-ma px-5 py-3.5 text-lg font-bold text-rung">Đã giữ chỗ cho bạn. Chuyển tiền trước giờ khóa là xong.</p>}<Title note={`Mã đơn ${o.id}, ${round.name.toLowerCase()}`} action={<StatusChip s={o.status} />} so={[["Tổng tiền", tien(total)], ["Số loại rau", items.filter((i) => i.kg > 0).length], ["Ngày hái", ThuNgay(round.harvest_on)]]}>Giao {thuNgay(round.deliver_on)}</Title></div>
      {track && <TheoDoi t={track} />}
      {o.status !== "cancelled" ? <section className="the-so"><OrderSteps s={o.status} times={times} plan={plan} /></section> : <p className="the-so">{o.cancel_reason}.</p>}
      {x.issues.filter((i) => i.status === "pending").map((i) => <section key={i.id} className="rounded-2xl border border-ot bg-white p-4"><h2>{i.cause === "shortage" ? `Thiếu ${soKg(i.kg)} ${names.crop(i.crop_id).toLowerCase()}` : `${names.crop(i.crop_id)} không đủ cho đợt này`}</h2><p className="my-2">{i.cause === "shortage" ? "Các HTX không đủ rau cho phần này." : `${soKg(i.kg)} chưa chắc có: HTX vừa đổi dự báo, hoặc rau chậm lớn, còn cách ly thuốc.`} Bạn muốn xử lý sao? Chưa chọn mà tới lúc giao thì được hoàn tiền.</p>
        <ActionForm action={chooseIssue} hidden={{ id: i.id }} className="grid gap-2 sm:grid-cols-3">{i.suggest_crop_id && <Submit name="choice" value="replace">Đổi sang {names.crop(i.suggest_crop_id).toLowerCase()}</Submit>}{i.cause === "forecast" && <Submit name="choice" value="move" className="nut nut-vien w-full">Dời sang đợt sau</Submit>}<Submit name="choice" value="refund" className="nut nut-vien w-full">{o.paid_at ? "Hoàn tiền phần này" : "Bỏ phần này"}</Submit></ActionForm></section>)}
      <section className="the-so"><h2>Giỏ rau</h2><ul className="divide-y divide-vien">{items.map((i) => <li key={i.id} className="flex items-center gap-3 py-3"><CropPhoto id={i.crop_id} photo={photo(i.crop_id)} className="size-14" /><span className="flex-1"><b>{names.crop(i.crop_id)}</b> {soKg(i.kg)}{i.substituted_for && <span className="phu block">Thay cho {names.crop(i.substituted_for).toLowerCase()}</span>}{i.kg < i.ordered_kg && <span className="phu block">Đã đặt {soKg(i.ordered_kg)}</span>}</span><span className="so">{tien(i.kg * i.price_per_kg)}<span className="phu block">{tien(i.price_per_kg)}/kg</span></span></li>)}</ul><p className="flex justify-between border-t border-vien py-3"><span>{o.ship_way === "pickup" ? "Tự tới lấy" : "Phí giao"}</span><span className="so">{o.ship_fee ? tien(o.ship_fee) : "Miễn phí"}</span></p><p className="flex justify-between border-t-2 border-la pt-3 text-xl font-bold"><span>Tổng</span><span>{tien(total)}</span></p>
        {o.dish_ids.length > 0 && <p className="phu mt-2">Để nấu: {o.dish_ids.map((d) => x.dishes.find((y) => y.id === d)?.name).filter(Boolean).join(", ")}</p>}{o.refund_due > 0 && <p className="mt-2 font-semibold text-ot">Đang chờ hoàn cho bạn {tien(o.refund_due)}</p>}{o.refunded > 0 && <p className="mt-2 font-semibold">Đã hoàn {tien(o.refunded)}</p>}</section>
      {o.status === "placed" && missing > 0 && <section className="the-so grid justify-items-center gap-2 text-center"><AutoRefresh /><h2>Chuyển {tien(missing)}</h2>{o.paid_amount > 0 && <p>Chợ đã nhận {tien(o.paid_amount)}, còn thiếu số này.</p>}
        <Qr text={bank ? vietQr({ bankBin: bank.bin, account: bank.account, amount: missing, memo }) : `RAU NI - MA THU, KHONG CHUYEN TIEN - ${o.id} - ${missing}`} label={bank ? "Mã QR chuyển khoản" : "Mã QR thử, không chuyển tiền được"} />
        {bank ? <dl className="grid w-full max-w-sm divide-y divide-vien text-left"><div className="flex items-center justify-between gap-3 py-2"><dt className="phu">{bankName(bank.bin)}</dt><dd className="flex items-center font-semibold">{bank.account}<CopyButton text={bank.account} label="Chép" /></dd></div><div className="flex items-center justify-between gap-3 py-2"><dt className="phu">Tên</dt><dd className="font-semibold">{bank.name}</dd></div><div className="flex items-center justify-between gap-3 py-2"><dt className="phu">Nội dung</dt><dd className="flex items-center font-semibold">{memo}<CopyButton text={memo} label="Chép" /></dd></div></dl> : <p className="chip chip-ot">Mã thử, không chuyển tiền được</p>}
        <p className="phu">{bank ? "Giữ đúng nội dung để chợ nhận ra đơn của bạn. " : ""}Trang này tự đổi khi chợ nhận được tiền. Đơn chưa nhận tiền tới {gioNgay(round.lock_at)} sẽ tự hủy.</p></section>}
      {o.refund_due > 0 && !x.home?.refund_account && <section className="the-so"><h2>Chợ hoàn {tien(o.refund_due)} vào đâu?</h2><ActionForm action={saveRefundAccount} className="mt-3 grid gap-3"><label><span className="nhan">Ngân hàng, số tài khoản, tên chủ tài khoản</span><input className="o" name="account" required maxLength={160} /></label><Submit>Lưu</Submit></ActionForm></section>}
      {o.status !== "cancelled" && !(track && track.way === "pickup") && <section className="the-so"><h2>{o.ship_way === "pickup" ? "Người tới lấy" : "Giao tới"}</h2><p className="mt-1">{o.ship_name}{o.ship_phone ? `, ${o.ship_phone}` : ""}</p><p>{o.ship_address}</p>{o.ship_note && <p className="phu">{o.ship_note}</p>}{["placed", "paid", "locked", "matched", "harvesting"].includes(o.status) && <Link className="mt-1 inline-flex min-h-11 items-center font-semibold lien" href="/cho/nha-minh">Đổi địa chỉ</Link>}</section>}
      {o.status === "delivering" && <section className="the-so"><h2>Nhận được rau rồi?</h2><p>Nhận giỏ xong, quét mã QR trên tem để xác nhận. Không quét được thì bấm nút dưới.</p><Link className="nut mt-3 w-full" href={`/nhan/${o.receipt_token}`}>Mở trang nhận rau</Link></section>}
      {["matched", "harvesting", "delivered"].includes(o.status) && <Link className="nut nut-vien" href={`/nhan/${o.receipt_token}`}>Xem rau từ luống nào</Link>}
      {o.status === "delivered" && (x.review ? <section className="the-so"><p>Bạn đã chấm <b>{x.review.rating}/5</b>{x.review.comment ? `: ${x.review.comment}` : ""}</p>{x.review.photo_id && <Photo id={x.review.id} photo={x.review.photo_id} className="mt-3 aspect-[4/3] w-48 rounded-2xl" sizes="200px" />}</section> : <section id="cham" className="the-so scroll-mt-24"><h2>Rau thế nào?</h2><DanhGia id={o.id} /></section>)}
      {x.complaints.map((c) => <section key={c.id} className="the-so"><h2>{COMPLAINT_LABEL[c.kind]}</h2><p className="mt-1">{c.message}</p>{c.answer ? <p className="mt-3 rounded-xl bg-nen p-3"><b>Chợ trả lời:</b> {c.answer}{c.refund > 0 && <b className="block">Hoàn {tien(c.refund)}</b>}</p> : <p className="phu mt-2">Đã gửi {gioNgay(c.created_at)}, đang chờ trả lời.</p>}</section>)}
      {mayComplain && !x.complaints.some((c) => c.status === "open") && <details className="the-so"><summary className="flex min-h-11 items-center font-semibold">Rau có vấn đề? Báo cho chợ</summary><ActionForm action={openComplaint} hidden={{ id: o.id }} reset className="mt-4 grid gap-4"><fieldset className="grid gap-2 sm:grid-cols-2"><legend className="nhan">Chuyện gì xảy ra?</legend>{Object.entries(COMPLAINT_LABEL).map(([k, l]) => <label key={k} className="chon"><input type="radio" name="kind" value={k} required />{l}</label>)}</fieldset><label><span className="nhan">Kể ngắn gọn</span><textarea className="o" name="message" rows={3} required maxLength={1000} /></label><ThaAnh name="photo" title="Ảnh rau bị lỗi" hint="Có ảnh thì chợ xử lý nhanh hơn" /><Submit>Gửi cho chợ</Submit></ActionForm></details>}
      {o.status === "delivered" && <Link className="nut nut-sang" href={`/cho?lai=${o.id}`}>Mua lại như đơn này</Link>}
      {canCustomerCancel(o.status, round.lock_at, now) && <ActionForm action={cancelOrder} hidden={{ id: o.id }} confirm="Hủy đơn này? Rau sẽ trả lại chợ."><Submit className="nut nut-ot w-full">Hủy đơn (miễn phí trước giờ khóa)</Submit></ActionForm>}
    </div>
  );
}
