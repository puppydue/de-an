import { eraseAccount, saveRefundAccount, signOutOthers } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { ROLE_LABEL } from "@/services/accounts";
import { pushKeys } from "@/services/notices";
import { currentSession, requireAny } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { PasswordForm } from "@/ui/password-form";
import { PushToggle } from "@/ui/pwa";
import { Field, Shell, Title } from "@/ui/shell";
export const metadata = { title: "Tài khoản" };
export default async function Page() {
  const u = await requireAny(), db = getDb(), s = await currentSession(), home = u.household_id ? await db.read(u, (r) => r.get("households", u.household_id!)) : null, sessions = s ? (await db.system((r) => r.list("sessions", { user_id: u.id }))).length : 0;
  return (
    <Shell user={u}><div className="grid max-w-2xl gap-5"><Title note={`${ROLE_LABEL[u.role]}${s ? `, ${s.phone}` : ". Bản xem thử nên không có mật khẩu."}`}>{u.name}</Title>
      <section className="the"><h2>Thông báo ra điện thoại</h2><p className="phu mt-1 mb-4">Nhận tin ngay cả khi không mở trang: đơn, giờ khóa, ngày hái, ngày giao.</p><PushToggle publicKey={(await pushKeys(db)).publicKey} /></section>
      {home && <section className="the"><h2>Nơi nhận tiền hoàn</h2><p className="phu mt-1 mb-4">Chợ chỉ dùng khi phải trả lại tiền cho bạn.</p><ActionForm action={saveRefundAccount} className="grid gap-4"><Field label="Ngân hàng, số tài khoản, tên chủ tài khoản"><input className="o" name="account" maxLength={160} defaultValue={home.refund_account ?? ""} required /></Field><Submit>Lưu</Submit></ActionForm></section>}
      {s && <><section className="the"><h2 className="mb-4">Đổi mật khẩu</h2><PasswordForm /></section>
        <section className="the"><h2>Các máy đang đăng nhập</h2><p className="phu mt-1 mb-4">{sessions > 1 ? `Ngoài máy này còn ${sessions - 1} máy khác.` : "Chỉ có máy này."}</p>{sessions > 1 && <ActionForm action={signOutOthers}><Submit className="nut nut-vien w-full sm:w-auto">Đăng xuất các máy khác</Submit></ActionForm>}</section></>}
      {home && <section className="the"><h2>Dữ liệu của bạn</h2><p className="phu mt-1 mb-4">Tải về mọi thứ chợ đang lưu về nhà bạn.</p><a className="nut nut-vien w-full sm:w-auto" href="/api/du-lieu-cua-toi" download>Tải dữ liệu của tôi</a>
        {s && <details className="mt-5 border-t border-vien pt-4"><summary className="min-h-8 font-semibold text-ot">Xóa tài khoản</summary><p className="my-3">Chợ xóa tên, số điện thoại, địa chỉ, nhận xét của bạn. Số kg và số tiền đơn cũ vẫn giữ, không còn gắn với bạn. Không lấy lại được.</p><ActionForm action={eraseAccount} confirm="Xóa hẳn tài khoản này?" className="grid gap-4"><Field label="Mật khẩu của bạn"><input className="o" name="password" type="password" autoComplete="current-password" required /></Field><Submit className="nut nut-ot w-full">Xóa tài khoản</Submit></ActionForm></details>}</section>}
    </div></Shell>
  );
}
