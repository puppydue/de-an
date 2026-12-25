/** Lịch gieo cả năm của từng loại rau. Mỗi hàng một loại, thanh xanh là tháng gieo được, cột viền đậm là tháng này. */
import type { SiteCrop } from "@/services/site";
import { CropPhoto } from "./photo";
const T = Array.from({ length: 12 }, (_, i) => i + 1);
export function MuaVu({ crops, month }: { crops: SiteCrop[]; month: number }) {
  return (
    <div className="rounded-[2rem] bg-white p-4 ring-1 ring-vien sm:p-8">
      <div className="grid gap-x-6 md:grid-cols-[230px_minmax(0,1fr)]" aria-hidden="true"><span className="max-md:hidden" /><div className="grid grid-cols-12 text-center text-sm font-medium text-mo">{T.map((m) => <span key={m} className={`py-1 ${m === month ? "rounded-t-xl bg-rung text-white" : ""}`}><span className="max-sm:hidden">T</span>{m}</span>)}</div></div>
      <ul className="grid max-md:gap-5">{crops.map((c) => { const now = c.sowMonths.includes(month); return <li key={c.id} className="grid items-center gap-x-6 gap-y-2 md:grid-cols-[230px_minmax(0,1fr)]"><div className="flex items-center gap-3 md:py-2.5"><CropPhoto id={c.id} photo={c.photo} className="size-14" /><div><h3 className="text-lg leading-tight">{c.name}</h3><p className={`text-[15px] ${now ? "text-la" : "text-mo"}`}>{now ? "Tháng này gieo được" : "Tháng này trái vụ"}</p></div></div>
        <p className="sr-only">{c.sowMonths.length ? `Gieo được tháng ${c.sowMonths.join(", ")}.` : "Chưa có tháng gieo."}</p>
        <div className="grid h-full grid-cols-12" aria-hidden="true">{T.map((m) => { const on = c.sowMonths.includes(m), a = on && !c.sowMonths.includes(m - 1), b = on && !c.sowMonths.includes(m + 1); return <span key={m} className={`grid items-center max-md:h-9 ${m === month ? "bg-rung/10" : ""}`}><span className={`block h-7 ${on ? "bg-[#7fb23c]" : "h-1! bg-vien"} ${a ? "rounded-l-full" : ""} ${b ? "rounded-r-full" : ""}`} /></span>; })}</div></li>; })}</ul>
      <p className="mt-5 flex flex-wrap gap-x-6 gap-y-1 text-[15px]"><span className="flex items-center gap-2"><span className="h-3 w-7 rounded-full bg-[#7fb23c]" />Gieo được</span><span className="flex items-center gap-2"><span className="h-3 w-7 rounded bg-rung" />Tháng này</span></p>
    </div>
  );
}
