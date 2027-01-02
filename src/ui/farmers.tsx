import { issuePassword, saveFarmer, savePlot, setUserActive } from "@/app/hanh-dong";
import type { Reader } from "@/data/db";
import { ActionForm, Submit } from "./form";
import { Empty, Field } from "./shell";

/** Lấy nông hộ, luống, tài khoản của một HTX. Gọi trong db.system vì quản lý không đọc được bảng tài khoản. */
export async function loadFarmers(r: Reader, coop: string) {
  const farmers = await r.list("farmers", { cooperative_id: coop }), users = await r.list("users", { cooperative_id: coop, role: "farmer" }), accounts = new Map((await r.list("accounts", { id: users.map((u) => u.id) })).map((a) => [a.id, a.phone]));
  const plots = await r.list("plots", { cooperative_id: coop });
  return farmers.map((f) => { const u = users.find((x) => x.farmer_id === f.id); return { ...f, user: u ? { id: u.id, active: u.active, phone: accounts.get(u.id) ?? null } : null, plots: plots.filter((p) => p.farmer_id === f.id) }; });
}
export type FarmerRow = Awaited<ReturnType<typeof loadFarmers>>[number];
const PlotForm = ({ farmer, p }: { farmer: string; p?: FarmerRow["plots"][number] }) => (
  <ActionForm action={savePlot} hidden={{ farmer, ...(p ? { id: p.id } : {}) }} reset={!p} className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:items-end"><label className="col-span-2 sm:col-span-1"><span className="nhan">Tên luống</span><input className="o" name="name" defaultValue={p?.name} required maxLength={60} /></label><label><span className="nhan">Diện tích (m²)</span><input className="o" name="area" type="number" inputMode="decimal" min={1} step="any" defaultValue={p?.area_m2} required /></label><label><span className="nhan">Đất nghỉ (ngày)</span><input className="o" name="rest" type="number" inputMode="numeric" min={0} max={60} defaultValue={p?.rest_days ?? 5} required /></label>
    <div className="col-span-2 flex gap-2 sm:col-span-1"><Submit className="nut nut-vien flex-1" name="active" value="1">{p ? p.active ? "Lưu" : "Dùng lại" : "Thêm luống"}</Submit>{p?.active && <Submit className="nut nut-ot flex-1" name="active" value="0">Ngừng</Submit>}</div></ActionForm>
);
export function Farmers({ list, coop, real }: { list: FarmerRow[]; coop: string; real: boolean }) {
  return (
    <div className="grid gap-4">
      {!list.length && <Empty>Chưa có nông hộ nào. Thêm người đầu tiên bên dưới.</Empty>}
      {list.map((f) => <article key={f.id} className="the-so"><div className="flex flex-wrap items-center gap-2"><h3 className="flex-1">{f.name}</h3><span className={`chip ${f.user?.phone && f.user.active ? "" : "chip-xam"}`}>{!f.user?.phone ? "Chưa có đăng nhập" : f.user.active ? f.user.phone : "Đã khóa"}</span></div><ul className="mt-3 flex flex-wrap gap-2">{f.plots.filter((p) => p.active).map((p) => <li key={p.id} className="rounded-xl bg-nen px-3.5 py-2 leading-snug"><span className="block text-sm text-mo">{p.name}</span><b className="font-semibold tabular-nums">{p.area_m2} m²</b></li>)}{!f.plots.some((p) => p.active) && <li className="phu">Chưa khai luống nào.</li>}</ul>
        <details className="mt-2"><summary className="flex min-h-11 items-center font-semibold">Thêm hoặc sửa luống</summary><div className="mt-3 grid gap-5">{f.plots.map((p) => <PlotForm key={`${p.id}${p.active}`} farmer={f.id} p={p} />)}<div className="border-t border-vien pt-4"><PlotForm farmer={f.id} /></div></div></details>
        <details className="mt-1"><summary className="flex min-h-11 items-center font-semibold">Thông tin và đăng nhập</summary><div className="mt-3 grid gap-5"><ActionForm action={saveFarmer} hidden={{ id: f.id, coop }} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"><Field label="Tên"><input className="o" name="name" defaultValue={f.name} required maxLength={80} /></Field><Field label="Số điện thoại liên hệ"><input className="o" name="phone" type="tel" defaultValue={f.phone ?? ""} /></Field><Submit className="nut nut-vien">Lưu</Submit></ActionForm>
          {f.user && real && <IssueForm id={f.user.id} phone={f.user.phone ?? f.phone ?? ""} has={!!f.user.phone} active={f.user.active} />}</div></details></article>)}
      <section className="the"><h2 className="mb-3">Thêm nông hộ</h2><ActionForm action={saveFarmer} hidden={{ coop }} reset className="grid gap-4 sm:grid-cols-2"><Field label="Tên"><input className="o" name="name" required maxLength={80} /></Field><Field label="Số điện thoại" note={real ? "Có số thì máy cấp luôn mật khẩu tạm" : undefined}><input className="o" name="phone" type="tel" inputMode="tel" /></Field><div className="sm:col-span-2"><Submit>Thêm</Submit></div></ActionForm></section>
    </div>
  );
}
/** Cấp mật khẩu tạm và khóa, mở tài khoản. */
export const IssueForm = ({ id, phone, has, active }: { id: string; phone: string; has: boolean; active: boolean }) => (
  <div className="grid gap-3 border-t border-vien pt-4"><ActionForm action={issuePassword} hidden={{ id }} confirm={has ? "Cấp mật khẩu tạm mới? Mật khẩu cũ hết dùng, mọi máy bị đăng xuất." : undefined} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end"><Field label="Số điện thoại đăng nhập"><input className="o" name="phone" type="tel" inputMode="tel" defaultValue={phone} required /></Field><Submit className="nut">{has ? "Cấp mật khẩu mới" : "Cấp đăng nhập"}</Submit></ActionForm>
    {has && <ActionForm action={setUserActive} hidden={{ id, active: active ? 0 : 1 }} confirm={active ? "Khóa tài khoản này? Người đó sẽ bị đăng xuất ngay." : undefined}><Submit className={`nut w-full sm:w-auto ${active ? "nut-ot" : "nut-vien"}`}>{active ? "Khóa tài khoản" : "Mở lại tài khoản"}</Submit></ActionForm>}</div>
);
