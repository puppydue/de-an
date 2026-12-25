"use client";
/** Giỏ hàng: giữ trong máy của khách, chưa đăng nhập cũng chọn được, đăng nhập xong vẫn còn. Giá và số kg còn lại luôn lấy mới từ chợ. */
import { ArrowRight, Heart, Minus, Plus, ShoppingBasket, Trash2, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition, type ReactNode } from "react";
import { toggleFavorite } from "@/app/hanh-dong";
import { dongGio as dong, khoa, maxOf, r1, type Hang } from "@/domain/basket";
import { soKg, thuNgay, tien } from "@/domain/dates";
import { CropPhoto } from "./photo";

export { khoa, maxOf, r1, type Hang } from "@/domain/basket";
interface Gio { kg: Record<string, number>; dishes: string[]; suggested: string[] }
const KEY = "cho-luong-gio", CHANGED = "cl:gio", EMPTY: Gio = { kg: {}, dishes: [], suggested: [] };
let last: { raw: string | null; value: Gio } = { raw: null, value: EMPTY };
const read = (): Gio => {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { /* trình duyệt chặn lưu */ }
  if (raw === last.raw) return last.value;
  let value = EMPTY;
  try { const x = JSON.parse(raw ?? "null") as Gio | null; if (x && typeof x.kg === "object") value = { kg: Object.fromEntries(Object.entries(x.kg).filter(([, v]) => typeof v === "number" && v > 0 && v <= 100)), dishes: x.dishes ?? [], suggested: x.suggested ?? [] }; } catch { /* dữ liệu hỏng thì coi như giỏ trống */ }
  last = { raw, value };
  return value;
};
const save = (g: Gio) => { try { localStorage.setItem(KEY, JSON.stringify(g)); } catch { last = { raw: last.raw, value: g }; } window.dispatchEvent(new Event(CHANGED)); };
const listen = (f: () => void) => { window.addEventListener(CHANGED, f); window.addEventListener("storage", f); return () => { window.removeEventListener(CHANGED, f); window.removeEventListener("storage", f); }; };
export function useGio() {
  const gio = useSyncExternalStore(listen, read, () => EMPTY);
  const set = useCallback((key: string, kg: number) => { const g = read(), next = { ...g.kg }; if (kg > 0) next[key] = r1(kg); else delete next[key]; save({ ...g, kg: next, ...(Object.keys(next).length ? {} : { dishes: [], suggested: [] }) }); }, []);
  const addDishes = useCallback((dishes: string[], suggested: string[]) => { const g = read(); save({ ...g, dishes: [...new Set([...g.dishes, ...dishes])].slice(-20), suggested: [...new Set([...g.suggested, ...suggested])].slice(-20) }); }, []);
  return { gio, set, addDishes, clear: useCallback(() => save(EMPTY), []) };
}
export const dongGio = (gio: Gio, hang: Hang[]) => dong(gio.kg, hang);
export const moGio = () => window.dispatchEvent(new Event("cl:mo-gio"));

/** Ảnh rau bay vào giỏ. Ai tắt hiệu ứng thì bỏ qua. */
export function bayVaoGio(from: Element | null) {
  const to = [...document.querySelectorAll("[data-gio]")].find((e) => e.getBoundingClientRect().width > 0), img = from?.closest("[data-hang]")?.querySelector("img");
  if (!to || !img || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const a = img.getBoundingClientRect(), b = to.getBoundingClientRect(), c = document.createElement("div"), size = Math.min(a.width, a.height, 150);
  c.setAttribute("aria-hidden", "true");
  Object.assign(c.style, { position: "fixed", left: `${a.left + a.width / 2 - size / 2}px`, top: `${a.top + a.height / 2 - size / 2}px`, width: `${size}px`, height: `${size}px`, borderRadius: "50%", zIndex: "80", pointerEvents: "none", backgroundImage: `url("${img.currentSrc || img.src}")`, backgroundSize: "cover", backgroundPosition: "center", boxShadow: "0 12px 30px #0d3b2680" });
  document.body.append(c);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const fly = c.animate([{ transform: "scale(1)" }, { transform: `translate(${dx * 0.45}px, ${Math.min(dy, 0) * 0.55 - 70}px) scale(.72) rotate(70deg)`, offset: 0.45 }, { transform: `translate(${dx}px, ${dy}px) scale(.12) rotate(200deg)`, opacity: 0.7 }], { duration: 720, easing: "cubic-bezier(.45,.1,.4,1)" });
  fly.onfinish = () => { c.remove(); to.animate([{ transform: "scale(1)" }, { transform: "scale(1.28) rotate(-8deg)" }, { transform: "scale(1)" }], { duration: 380, easing: "cubic-bezier(.3,1.7,.5,1)" }); };
  fly.oncancel = () => c.remove();
}

const nho = "grid size-11 shrink-0 place-items-center rounded-full transition-colors disabled:opacity-35 nhun";
export function Stepper({ value, max, onChange, label, step = 0.5 }: { value: number; max: number; onChange: (n: number) => void; label: string; step?: number }) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-1 rounded-full bg-nen p-0.5" role="group" aria-label={`Số kg ${label}`}>
      <button type="button" className={`${nho} bg-white ring-1 ring-vien hover:bg-non`} aria-label={`Bớt ${label}`} disabled={value <= 0} onClick={() => onChange(r1(Math.max(0, value - step)))}><Minus className="size-5" aria-hidden="true" /></button>
      <output className="min-w-14 overflow-clip text-center font-semibold tabular-nums"><span key={value} className="so-lat inline-block">{soKg(value)}</span></output>
      <button type="button" className={`${nho} bg-la text-white hover:bg-la-dam`} aria-label={`Thêm ${label}`} disabled={value >= max} onClick={() => onChange(r1(Math.min(max, value + step)))}><Plus className="size-5" aria-hidden="true" /></button>
    </div>
  );
}
/** Nút trên thẻ rau: chưa chọn thì là "Thêm vào giỏ", chọn rồi thì thành cộng trừ. */
export function ThemGio({ h, step = 0.5, first = 1 }: { h: Hang; step?: number; first?: number }) {
  const { gio, set } = useGio(), max = maxOf(h.left), kg = Math.min(gio.kg[khoa(h)] ?? 0, max), box = useRef<HTMLDivElement>(null);
  if (max <= 0) return <p className="grid min-h-12 place-items-center rounded-full bg-[#eceeec] text-[15px] font-medium text-[#46504a]">Hết chỗ đặt</p>;
  return <div ref={box}>{kg > 0 ? <Stepper label={h.name.toLowerCase()} value={kg} max={max} step={step} onChange={(n) => { if (n > kg) bayVaoGio(box.current); set(khoa(h), n); }} />
    : <button type="button" className="nut w-full rounded-full px-3 text-[15px]" style={{ minHeight: 48 }} aria-label={`Thêm ${h.name.toLowerCase()} vào giỏ`} onClick={() => { bayVaoGio(box.current); set(khoa(h), Math.min(first, max)); }}><Plus className="size-5" aria-hidden="true" /><span>Thêm<span className="max-sm:hidden"> vào giỏ</span></span></button>}</div>;
}
export function TimRau({ cropId, name, on: init, guest, className = "" }: { cropId: string; name: string; on: boolean; guest?: boolean; className?: string }) {
  const [on, setOn] = useState(init), [busy, start] = useTransition();
  if (guest) return null;
  return <button type="button" aria-pressed={on} aria-label={`${on ? "Bỏ thích" : "Thích"} ${name.toLowerCase()}`} disabled={busy} onClick={() => { setOn(!on); start(async () => { const r = await toggleFavorite(cropId); if ("error" in r) setOn(on); else setOn(r.on); }); }} className={`nhun grid size-11 place-items-center rounded-full bg-white/95 text-la-dam shadow-md ${className}`}><Heart key={String(on)} className={`nay size-5.5 ${on ? "fill-[#d43f3a] text-[#d43f3a]" : ""}`} aria-hidden="true" /></button>;
}

/** Nút giỏ trên đầu trang và ngăn kéo mở ra từ bên phải. */
export function GioNut({ hang, canOrder }: { hang: Hang[]; canOrder: boolean }) {
  const { gio, set } = useGio(), lines = dongGio(gio, hang), box = useRef<HTMLDialogElement>(null), path = usePathname(), total = lines.reduce((s, l) => s + l.kg * l.price, 0), rounds = [...new Set(lines.map((l) => l.round))];
  useEffect(() => { const open = () => { if (!box.current?.open) box.current?.showModal(); }; window.addEventListener("cl:mo-gio", open); return () => window.removeEventListener("cl:mo-gio", open); }, []);
  useEffect(() => { box.current?.close(); }, [path]);
  return (
    <>
      <button type="button" data-gio onClick={moGio} aria-label={`Giỏ rau, ${lines.length} loại`} className="relative grid size-11 shrink-0 place-items-center rounded-full bg-non text-la-dam transition-colors hover:bg-[#d7e8c8]"><ShoppingBasket className="size-5.5" aria-hidden="true" />{lines.length > 0 && <span key={lines.length} className="nay absolute -top-1 -right-1 grid h-5.5 min-w-5.5 place-items-center rounded-full bg-la px-1 text-xs font-bold text-white ring-2 ring-white">{lines.length}</span>}</button>
      <dialog ref={box} aria-label="Giỏ rau của bạn" className="ngan-keo" onClick={(e) => { if (e.target === e.currentTarget) box.current?.close(); }}>
        <div className="flex h-full flex-col">
          <div className="flex items-center gap-3 border-b border-vien px-5 py-3"><h2 className="flex-1">Giỏ rau</h2><button type="button" aria-label="Đóng giỏ" className="grid size-11 place-items-center rounded-full hover:bg-nen" onClick={() => box.current?.close()}><X className="size-6" aria-hidden="true" /></button></div>
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {!lines.length && <div className="grid h-full place-content-center justify-items-center gap-2 text-center"><span className="grid size-24 place-items-center rounded-full bg-non text-la"><ShoppingBasket className="lay size-11" strokeWidth={1.6} aria-hidden="true" /></span><p className="mt-2 text-lg font-semibold">Giỏ đang trống</p><p className="phu max-w-60">Thêm vài loại rau còn trên luống, vườn sẽ hái đúng số bạn đặt.</p><Link href={canOrder ? "/cho" : "/rau"} className="nut mt-3">Xem rau tuần này</Link></div>}
            {rounds.map((r) => { const mine = lines.filter((l) => l.round === r); return <section key={r} className="mb-5"><h3 className="chip mb-1">{mine[0].roundName}, giao {thuNgay(mine[0].deliverOn)}</h3><ul className="divide-y divide-vien">{mine.map((l) => <li key={l.cropId} className="dong-gio py-3.5"><div className="flex items-center gap-3"><CropPhoto id={l.cropId} photo={l.photo} className="size-16" /><div className="flex-1"><p className="font-semibold">{l.name}</p><p className="phu text-sm">{tien(l.price)}/kg</p></div><b className="tabular-nums">{tien(l.kg * l.price)}</b></div><div className="mt-2 flex items-center justify-between gap-3 pl-19"><Stepper label={`${l.name.toLowerCase()} trong giỏ`} value={l.kg} max={maxOf(l.left)} onChange={(n) => set(khoa(l), n)} /><button type="button" aria-label={`Bỏ ${l.name.toLowerCase()} khỏi giỏ`} className="grid size-11 place-items-center rounded-full text-mo hover:bg-[#fbe6e4] hover:text-ot" onClick={() => set(khoa(l), 0)}><Trash2 className="size-5" aria-hidden="true" /></button></div>{l.cut && <p className="mt-1 pl-19 text-sm font-medium text-ot">Chỉ còn {soKg(l.kg)}, đã giảm cho vừa.</p>}</li>)}</ul></section>; })}
          </div>
          {lines.length > 0 && <div className="border-t border-vien bg-nen px-5 py-4"><p className="flex items-baseline justify-between"><span>Tạm tính</span><b className="text-2xl font-bold tabular-nums"><span key={total} className="so-lat inline-block">{tien(total)}</span></b></p><p className="phu mb-3 text-sm">Hủy miễn phí trước giờ khóa đơn.{rounds.length > 1 ? " Mỗi đợt giao một ngày nên tách thành từng đơn." : ""}</p><Link href={canOrder ? "/cho/thanh-toan" : "/dang-nhap?ve=thanh-toan"} className="nut mui-ten w-full">{canOrder ? "Đặt trước" : "Đăng nhập để đặt"}<ArrowRight className="size-5" aria-hidden="true" /></Link></div>}
        </div>
      </dialog>
    </>
  );
}
/** Thanh giỏ dính ở đáy màn hình điện thoại khi đang xem chợ. */
export function ThanhGio({ hang }: { hang: Hang[] }) {
  const { gio } = useGio(), lines = dongGio(gio, hang);
  if (!lines.length) return null;
  return <button type="button" onClick={moGio} className="thanh-gio fixed inset-x-3 bottom-[calc(4.6rem+env(safe-area-inset-bottom))] z-20 flex min-h-14 items-center gap-3 rounded-2xl bg-rung px-4 text-left text-white shadow-xl lg:hidden"><ShoppingBasket className="size-6 text-ma" aria-hidden="true" /><span className="flex-1 leading-tight font-semibold">{lines.length} loại, {soKg(r1(lines.reduce((s, l) => s + l.kg, 0)))}</span><b className="tabular-nums">{tien(lines.reduce((s, l) => s + l.kg * l.price, 0))}</b><ArrowRight className="size-5 text-ma" aria-hidden="true" /></button>;
}
/** Bọc một món hàng để ảnh trong đó bay được vào giỏ. */
export const MonHang = ({ children, className = "", as: As = "div" }: { children: ReactNode; className?: string; as?: "div" | "li" | "article" }) => <As data-hang className={className}>{children}</As>;
