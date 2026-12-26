import { createStaff } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { gioNgay } from "@/domain/dates";
import { ROLE_LABEL } from "@/services/accounts";
import { requireUser } from "@/services/session";
import { IssueForm } from "@/ui/farmers";
import { ActionForm, Submit } from "@/ui/form";
import { Empty, Field, Title } from "@/ui/shell";
export const metadata = { title: "Người dùng" };
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();
export default async function Page({ searchParams }: { searchParams: Promise<{ tim?: string }> }) {
  const me = await requireUser("coordinator"), { tim = "" } = await searchParams, db = getDb(), real = db.mode === "that", q = plain(tim.trim());
  const x = await db.system(async (r) => ({ users: await r.list("users"), acc: new Map((await r.list("accounts")).map((a) => [a.id, a])), coops: await r.list("cooperatives", { active: true }) }));
  const ORDER = ["coordinator", "manager", "farmer", "household"], all = x.users.map((u) => ({ u, a: x.acc.get(u.id) })).filter(({ u, a }) => !q || plain(u.name).includes(q) || !!a?.phone.includes(q)).sort((a, b) => ORDER.indexOf(a.u.role) - ORDER.indexOf(b.u.role) || a.u.name.localeCompare(b.u.name, "vi")), show = all.slice(0, 60);
  return (
    <><Title note="Cấp mật khẩu tạm khi có người quên. Hãy gọi lại đúng số đã đăng ký để chắc là chính họ.">Người dùng</Title>
      <form className="mb-5 flex gap-2"><input className="o flex-1" name="tim" defaultValue={tim} aria-label="Tìm theo tên hoặc số điện thoại" placeholder="Tên hoặc số điện thoại" /><button className="nut">Tìm</button></form>
      {show.length ? <ul className="grid items-start gap-3 lg:grid-cols-2 [&>:has([open])]:col-span-full">{show.map(({ u, a }) => <li key={u.id} className="the"><details><summary className="flex min-h-8 flex-wrap items-center gap-2"><span className="flex-1 font-semibold">{u.name}<span className="phu block font-normal">{ROLE_LABEL[u.role]}{u.cooperative_id ? `, ${x.coops.find((c) => c.id === u.cooperative_id)?.name ?? ""}` : ""}</span></span><span className={`chip ${a && u.active ? "" : "chip-xam"}`}>{!u.active ? "Đã khóa" : a ? a.phone : "Chưa có đăng nhập"}</span></summary>
        <div className="mt-3 grid gap-3">{a && <p className="phu">{a.last_login_at ? `Vào lần cuối ${gioNgay(a.last_login_at)}` : "Chưa vào lần nào"}{a.must_change ? ", còn dùng mật khẩu tạm" : ""}.</p>}{u.id === me.id ? <p>Đây là bạn. Đổi mật khẩu ở mục Tài khoản.</p> : real ? <IssueForm id={u.id} phone={a?.phone ?? ""} has={!!a} active={u.active} /> : <p className="phu">Bản xem thử không có mật khẩu.</p>}</div></details></li>)}</ul> : <Empty>Không thấy ai.</Empty>}
      {all.length > show.length && <p className="phu mt-3">Còn {all.length - show.length} người nữa, hãy gõ tên để tìm.</p>}
      <section className="the mt-7"><h2 className="mb-1">Thêm quản lý HTX hoặc điều phối</h2><p className="phu mb-4">Nông hộ thêm trong trang HTX. Gia đình tự đăng ký.</p><ActionForm action={createStaff} reset className="grid gap-4 sm:grid-cols-2"><Field label="Tên"><input className="o" name="name" required maxLength={80} /></Field><Field label="Số điện thoại"><input className="o" name="phone" type="tel" inputMode="tel" required /></Field><Field label="Vai trò"><select className="o" name="role"><option value="manager">Quản lý HTX</option><option value="coordinator">Điều phối</option></select></Field><Field label="HTX" note="Điều phối thì bỏ qua ô này"><select className="o" name="coop">{x.coops.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field><div className="sm:col-span-2"><Submit>Thêm và cấp mật khẩu tạm</Submit></div></ActionForm></section></>
  );
}
