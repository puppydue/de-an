import { saveHousehold } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { Field, Title } from "@/ui/shell";
export const metadata = { title: "Nhà mình" };
const TASTES = ["canh", "xào", "luộc", "thanh đạm", "đậm đà", "chay", "lẩu", "gỏi", "chua"], AVOID = ["tôm", "cua", "cá", "trứng", "đậu phộng", "đậu nành", "bột mì"];
export default async function Page() {
  const u = await requireUser("household"), h = (await getDb().read(u, (r) => r.get("households", u.household_id!)))!;
  const box = (name: string, v: string, on: boolean) => <label key={v} className="chon"><input type="checkbox" name={name} value={v} defaultChecked={on} />{v}</label>;
  return <><Title note="Dùng để gợi ý món. Chỉ nhà bạn và điều phối thấy.">{h.name}</Title><ActionForm action={saveHousehold} className="grid gap-6"><div className="grid grid-cols-2 gap-4"><Field label="Số người ăn"><input className="o" type="number" name="size" min={1} max={20} defaultValue={h.size} required /></Field><Field label="Số bữa nấu mỗi tuần"><input className="o" type="number" name="meals" min={1} max={21} defaultValue={h.meals_per_week} required /></Field></div><fieldset><legend className="nhan">Hay ăn món gì</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{TASTES.map((t) => box("taste", t, h.tastes.includes(t)))}</div></fieldset><fieldset><legend className="nhan">Dị ứng hoặc không ăn</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{AVOID.map((t) => box("avoid", t, h.avoid.includes(t)))}</div><div className="mt-3"><Field label="Thứ khác, cách nhau dấu phẩy" note="Món có những thứ này sẽ bị loại bằng luật, không giao cho AI."><input className="o" name="avoidMore" defaultValue={h.avoid.filter((a) => !AVOID.includes(a)).join(", ")} /></Field></div></fieldset><label className="chon items-start"><input className="mt-1" type="checkbox" name="messages" defaultChecked={h.accepts_messages} /><span>Cho chợ gửi gợi ý món và tin cứu rau<span className="phu block font-normal">Không chọn thì chỉ nhận tin về đơn của bạn</span></span></label><Submit>Lưu</Submit></ActionForm></>;
}
