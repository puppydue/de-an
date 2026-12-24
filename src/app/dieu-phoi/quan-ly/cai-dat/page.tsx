import { saveAutoRound, saveBank, saveShop } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { BANKS } from "@/domain/bank";
import { requireUser } from "@/services/session";
import { getSecrets, getSettings } from "@/services/settings";
import { ActionForm, Submit } from "@/ui/form";
import { siteUrl } from "@/ui/qr";
import { CopyButton } from "@/ui/refresh";
import { Field, Title } from "@/ui/shell";
export const metadata = { title: "Cài đặt" };
const DAYS = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
export default async function Page() {
  await requireUser("coordinator");
  const db = getDb(), s = await db.system(getSettings), a = s.autoRound, key = (await getSecrets(db)).bankKey, hook = `${siteUrl()}/api/ngan-hang/sepay`;
  const num = (label: string, name: string, v: number, min: number, max: number, note?: string) => <Field label={label} note={note}><input className="o" name={name} type="number" inputMode="decimal" min={min} max={max} step="any" defaultValue={v} required /></Field>;
  return (
    <div className="grid gap-6"><Title>Cài đặt</Title>
      <section className="the"><h2>Tài khoản nhận tiền</h2><p className="phu mt-1 mb-4">Khách quét mã VietQR là đúng số tiền và mã đơn. Lưu xong, hãy tự quét thử một đơn để chắc tên hiện đúng.</p><ActionForm action={saveBank} className="grid gap-4 sm:grid-cols-2"><Field label="Ngân hàng"><select className="o" name="bin" defaultValue={s.bank?.bin ?? ""}><option value="">Chưa chọn</option>{BANKS.map(([b, n]) => <option key={b} value={b}>{n}</option>)}</select></Field><Field label="Số tài khoản"><input className="o" name="account" inputMode="numeric" defaultValue={s.bank?.account} maxLength={24} /></Field><Field label="Tên chủ tài khoản" note="Không dấu, như trên thẻ"><input className="o" name="name" defaultValue={s.bank?.name} maxLength={60} /></Field><div className="self-end"><Submit>Lưu tài khoản</Submit></div></ActionForm></section>
      <section className="the"><h2>Tự xác nhận tiền vào</h2><p className="mt-1">Đăng ký SePay, nối tài khoản ngân hàng, rồi tạo một webhook với hai dòng dưới đây. Từ đó tiền vào là đơn tự chuyển sang “Đã trả tiền”.</p><dl className="mt-4 grid gap-3"><div className="rounded-xl bg-nen p-3"><dt className="phu">Địa chỉ nhận</dt><dd className="break-all">{hook}</dd><CopyButton text={hook} label="Chép địa chỉ" /></div><div className="rounded-xl bg-nen p-3"><dt className="phu">Khóa API (kiểu xác thực: API Key)</dt><dd>•••• {key.slice(-4)}</dd><CopyButton text={key} label="Chép khóa" /></div></dl><p className="phu mt-3">Khóa này như chìa khóa két, đừng gửi cho ai ngoài SePay. Không dùng SePay thì bấm “Đã nhận tiền” ở từng đơn.</p></section>
      <section className="the"><h2 className="mb-4">Tự mở đợt mỗi tuần</h2><ActionForm action={saveAutoRound} className="grid gap-4 sm:grid-cols-2"><label className="chon sm:col-span-2"><input type="checkbox" name="on" defaultChecked={a.on} />Bật tự mở đợt</label><Field label="Hái vào"><select className="o" name="weekday" defaultValue={a.harvestWeekday}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></Field>{num("Giao sau khi hái (ngày)", "deliver", a.deliverAfterDays, 0, 3, "0 là giao ngay trong ngày")}{num("Mở đặt trước ngày hái (ngày)", "before", a.openDaysBefore, 2, 14)}{num("Khóa đơn lúc (giờ)", "hour", a.lockHour, 0, 23, "Khóa vào ngày trước ngày hái")}<div className="sm:col-span-2"><Submit>Lưu lịch</Submit></div></ActionForm></section>
      <section className="the"><h2 className="mb-4">Quy định của chợ</h2><ActionForm action={saveShop} className="grid gap-4 sm:grid-cols-2"><Field label="Số điện thoại của chợ" note="Hiện ở cuối website"><input className="o" name="hotline" type="tel" defaultValue={s.hotline} maxLength={40} /></Field><Field label="Khung giờ giao" note="Ví dụ: 8 giờ đến 11 giờ sáng"><input className="o" name="hours" defaultValue={s.deliveryHours} maxLength={80} /></Field>{num("Mỗi nhà giữ tối đa khi chưa trả tiền (kg)", "max", s.maxUnpaidKg, 1, 1000)}{num("Phí sàn (%)", "fee", s.feePercent, 0, 50, "Trừ vào tiền trả HTX, tính cho các đợt chưa trả")}<div className="sm:col-span-2"><Submit>Lưu</Submit></div></ActionForm></section></div>
  );
}
