import { joinCourier } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { CuaVao } from "@/ui/cua-vao";
import { ActionForm, Submit } from "@/ui/form";
import { ChonKhu } from "@/ui/nguoi-giao-form";
import { Field } from "@/ui/shell";
export const metadata = { title: "Đăng ký giao rau" };
export default async function Page() {
  const coops = await getDb().system((r) => r.list("cooperatives", { active: true }));
  return <CuaVao><h1>Đăng ký giao rau</h1><p className="phu mt-2 mb-6">Chọn HTX quen bạn. HTX gọi hỏi, nhận bạn rồi gửi đường dẫn nhận giỏ.</p><ActionForm action={joinCourier} className="grid gap-5 sm:grid-cols-2"><Field label="Tên của bạn"><input className="o" name="name" autoComplete="name" required maxLength={60} /></Field><Field label="Số điện thoại"><input className="o" name="phone" type="tel" autoComplete="tel" required /></Field><Field label="HTX quen bạn"><select className="o" name="coop" required defaultValue=""><option value="" disabled>Chọn HTX</option>{coops.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field><ChonKhu note="Bạn chạy được khu nào?" /><label className="chon items-start sm:col-span-2"><input type="checkbox" className="mt-1" name="ok" required />Tôi chỉ dùng địa chỉ, số điện thoại của khách để giao rau, không đưa cho ai</label><div className="sm:col-span-2"><Submit>Gửi đăng ký</Submit></div></ActionForm></CuaVao>;
}
