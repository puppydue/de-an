/** Lịch gieo cả năm của từng loại rau. Mỗi hàng một loại, thanh vàng là tháng gieo được, cột đậm là tháng này. Điện thoại: tên và dải tháng nằm gọn cạnh ảnh. */
import type { SiteCrop } from "@/services/site";
import { CropPhoto } from "./photo";
const T = Array.from({ length: 12 }, (_, i) => i + 1);
export function MuaVu({ crops, month }: { crops: SiteCrop[]; month: number }) {
  return (
    <div className="lich-gieo rounded-3xl bg-white p-4 ring-1 ring-vien sm:p-8">
      <div className="mua-dau" aria-hidden="true">{T.map((m) => <span key={m} data-nay={m === month || undefined}><span className="max-sm:hidden">T</span>{m}</span>)}</div>
      <ul>{crops.map((c) => { const now = c.sowMonths.includes(month); return <li key={c.id}><CropPhoto id={c.id} photo={c.photo} className="mua-anh" /><div className="mua-ten"><h3>{c.name}</h3><p className={now ? "text-la" : "text-mo"}>{now ? "Tháng này gieo được" : "Tháng này trái vụ"}</p></div>
        <p className="sr-only">{c.sowMonths.length ? `Gieo được tháng ${c.sowMonths.join(", ")}.` : "Chưa có tháng gieo."}</p>
        <div className="mua-dai" aria-hidden="true">{T.map((m) => { const on = c.sowMonths.includes(m), a = on && !c.sowMonths.includes(m - 1), b = on && !c.sowMonths.includes(m + 1); return <span key={m} data-nay={m === month || undefined}><i data-on={on || undefined} className={`${a ? "rounded-l-full" : ""} ${b ? "rounded-r-full" : ""}`} /></span>; })}</div></li>; })}</ul>
      <p className="mua-chu"><span><i className="bg-[#e0a800]" />Gieo được</span><span><i className="bg-rung" />Tháng này</span></p>
    </div>
  );
}
