import Link from "next/link";
import { CROPS } from "@/config/gia-dinh";
import { tien } from "@/domain/dates";
import { floorPrice } from "@/domain/price";
import { requireUser } from "@/services/session";
import { CropPhoto } from "@/ui/photo";
import { LuoiSo } from "@/ui/o-so";
import { Title } from "@/ui/shell";
export const metadata = { title: "Vụ mẫu" };
/** Một vụ cải ngọt ghi đủ từ gieo tới bán, để bà con xem trước khi ghi vụ của mình. Mọi con số là giả định. */
const LOGS: [string, string, string][] = [["Ngày 1", "Gieo hạt", "Luống 1, 20 m². Máy tự tính ngày hái dự kiến."], ["Ngày 2 tới 24", "Tưới nước", "Mỗi lần tưới bấm một cái. Quên một hôm cũng không sao."], ["Ngày 8", "Bón phân", "Ghi tên phân và lượng vào ô ghi chú."], ["Ngày 12", "Phun thuốc", "Ghi tên thuốc và số ngày cách ly in trên nhãn, ví dụ 7 ngày. Máy khóa không cho hái trước ngày 19."], ["Ngày 25", "Chụp ảnh", "Một tấm trước khi hái để khách xem."], ["Ngày 26", "Thu hoạch", "Cân được 28 kg. Bấm Kết thúc lứa khi hái xong."]];
const MONEY: [string, number][] = [["Hạt giống", 40000], ["Phân bón", 90000], ["Thuốc sinh học", 50000], ["Công làm", 160000]], KG = 28, SOLD = 26;
export default async function Page() {
  await requireUser("farmer");
  const c = CROPS[0], spend = MONEY.reduce((s, [, m]) => s + m, 0), income = SOLD * c.price_per_kg, floor = floorPrice(spend, KG)!;
  return (
    <div className="grid gap-6"><Title note="Một vụ ghi đủ để bà con xem cách làm. Mọi con số ở đây là giả định, không phải lời khuyên kỹ thuật.">Vụ mẫu</Title>
      <section className="the flex items-center gap-4"><CropPhoto id={c.id} className="size-20" /><div><h2>{c.name}, Luống 1</h2><p className="phu">20 m², hái sau 25 ngày (giả định)</p></div></section>
      <section><h2 className="mb-2">Nhật ký</h2><ol className="the divide-y divide-vien py-1">{LOGS.map(([d, t, n]) => <li key={t} className="grid gap-x-4 py-3 sm:grid-cols-[130px_1fr]"><span className="font-semibold text-la-dam">{d}</span><span><b>{t}</b><span className="phu block">{n}</span></span></li>)}</ol></section>
      <section><h2 className="mb-2">Thu chi</h2><div className="the"><ul className="divide-y divide-vien">{MONEY.map(([t, m]) => <li key={t} className="flex justify-between py-2"><span>{t}</span><span className="so">−{tien(m)}</span></li>)}<li className="flex justify-between py-2"><span>Bán {SOLD} kg</span><span className="so">+{tien(income)}</span></li></ul><LuoiSo className="mt-4" so={[["Còn lời", tien(income - spend), "la"], ["Thấp nhất nên bán", `${tien(floor.perKg)}/kg`], ["Rau hái được", `${KG} kg`]]} /><p className="phu mt-2 text-[15px]">Giá thấp nhất là tiền chi chia cho số kg hái được. Bán dưới giá này là lỗ.</p></div></section>
      <Link href="/nong-ho/gieo" className="nut">Ghi lứa của tôi</Link></div>
  );
}
