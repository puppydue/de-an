/** Mùa gieo của từng loại rau, một hàng một luống. Cột tô sáng là tháng này. */
import type { SiteCrop } from "@/services/site";
const T = Array.from({ length: 12 }, (_, i) => i + 1), HANG = "grid grid-cols-12 items-end";
export function MuaVu({ crops, month }: { crops: SiteCrop[]; month: number }) {
  return (
    <div className="mua-vu rounded-[2rem] p-3.5 text-white sm:p-7">
      <div className="grid sm:grid-cols-[140px_minmax(0,1fr)]" aria-hidden="true"><span /><div className={`${HANG} px-3 pb-2 text-center text-sm font-semibold`}>{T.map((m) => <span key={m} className={m === month ? "rounded-full bg-ma text-rung" : "text-white/90"}>{m}</span>)}</div></div>
      <ul className="grid gap-2.5">{crops.map((c) => <li key={c.id} className="hang-luong grid items-center rounded-3xl bg-[#38230f] pt-2 sm:grid-cols-[140px_minmax(0,1fr)] sm:rounded-full"><h3 className="px-4 font-dau text-xl font-extrabold sm:pl-6">{c.name}</h3>
        <p className="sr-only">{c.sowMonths.length ? `Gieo được tháng ${c.sowMonths.join(", ")}.` : "Chưa có tháng gieo."}</p>
        <div className={`${HANG} px-3`} aria-hidden="true">{T.map((m) => <span key={m} className={`flex h-12 items-end justify-center rounded-t-lg ${m === month ? "bg-[#6d4a2f]" : ""}`}>{c.sowMonths.includes(m) && <svg viewBox="-24 -32 48 34" className="cay-mua w-full max-w-11"><path d="M0 0C-3-9-14-15-22-13-19-4-9 0 0 0Z" fill="#94c447" /><path d="M0 0C3-10 13-17 23-15 20-5 10 1 0 0Z" fill="#7fb23c" /><path d="M0 0C-8-9-8-22 0-29 8-21 8-9 0 0Z" fill="#c4e04f" /></svg>}</span>)}</div></li>)}</ul>
    </div>
  );
}
