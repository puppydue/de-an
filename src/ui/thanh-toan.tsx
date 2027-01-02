"use client";
import { Home, MapPin, MapPinPlus, ShieldCheck, Store, Truck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addAddress, checkout } from "@/app/hanh-dong";
import { soKg, thuNgay, tien } from "@/domain/dates";
import { shipFee, type FeeRule, type ShipWay } from "@/domain/giao-hang";
import type { SavedAddress } from "@/data/types";
import { AddressFields } from "./dia-chi";
import { ActionForm, Submit, type Result } from "./form";
import { dongGio, khoa, moGio, useGio, type Hang } from "./gio";
import { CropPhoto } from "./photo";

/** Trang thanh toán: xem lại rau, chọn nơi nhận, dặn người giao rồi đặt. Đặt xong mở thẳng đơn để chuyển tiền. */
export interface CachGiao extends FeeRule { slots: string[]; pickup: { name: string; address: string } | null }
export function ThanhToan({ ship: cach, hang, home, addresses, districts, note, credit = 0 }: { /** Tiền chợ đang nợ nhà này. */ credit?: number; ship: CachGiao; hang: Hang[]; home: { name: string; phone: string | null; address: string | null; district: string }; addresses: SavedAddress[]; districts: string[]; note: string }) {
  const { gio, clear } = useGio(), lines = dongGio(gio, hang), router = useRouter(), ready = !!home.address && !!home.phone, [ship, setShip] = useState(ready ? "" : addresses[0]?.label ?? ""), [more, setMore] = useState(!ready && !addresses.length), [going, setGoing] = useState(false), rounds = [...new Set(lines.map((l) => l.round))], total = lines.reduce((s, l) => s + l.kg * l.price, 0), [way, setWay] = useState<ShipWay>("home"), khu = (ship ? addresses.find((a) => a.label === ship)?.district : null) ?? home.district, phi = rounds.reduce((s, r) => s + shipFee(cach, way, khu, lines.filter((l) => l.round === r).reduce((t, l) => t + l.kg * l.price, 0)), 0), thieu = cach.freeFrom - Math.min(...rounds.map((r) => lines.filter((l) => l.round === r).reduce((t, l) => t + l.kg * l.price, 0)));
  const send = async (p: Result, d: FormData): Promise<Result> => { const r = await checkout(p, d); if (r.done) { setGoing(true); clear(); router.push(r.done); } return r; };
  if (going) return <p className="rounded-3xl bg-white p-10 text-center text-lg font-semibold ring-1 ring-vien" role="status">Đã giữ chỗ, đang mở đơn của bạn…</p>;
  if (!lines.length) return <div className="rounded-3xl bg-white p-10 text-center ring-1 ring-vien"><p className="text-lg font-semibold">Giỏ đang trống</p><Link href="/cho" className="nut mt-4">Vào chợ chọn rau</Link></div>;
  const places: [string, string, string, typeof Home][] = [...(ready ? [["", "Nhà mình", `${home.name}, ${home.phone}. ${home.address}, ${home.district}`, Home] as [string, string, string, typeof Home]] : []), ...addresses.map((a): [string, string, string, typeof Home] => [a.label, a.label, `${a.name}, ${a.phone}. ${a.address}, ${a.district}`, MapPin])];
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8">
      <div className="grid gap-6">
        {(cach.pickup || cach.slots.length > 0) && <section className="the-so"><h2>Nhận cách nào?</h2>{cach.pickup && <div className="mt-4 grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Cách nhận rau">{([["home", "Giao tận nhà", "Có người giao, xem được xe đang ở đâu", Truck], ["pickup", "Tôi tự tới lấy", `${cach.pickup.name}. Không mất phí giao`, Store]] as const).map(([k, l, t, I]) => <label key={k} className="chon items-start py-3"><input type="radio" className="mt-0.5" name="chon-cach" checked={way === k} onChange={() => setWay(k)} /><span className="flex-1"><span className="flex items-center gap-2 font-semibold"><I className="size-4.5 text-la" aria-hidden="true" />{l}</span><span className="phu block font-normal">{t}</span></span></label>)}</div>}
          {cach.slots.length > 0 && <fieldset className="mt-4"><legend className="nhan">Giờ nào tiện?</legend><div className="flex flex-wrap gap-2">{cach.slots.map((x, i) => <label key={x} className="kieu flex cursor-pointer items-center has-checked:bg-la has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-la"><input form="dat-don" type="radio" className="sr-only" name="slot" value={x} defaultChecked={i === 0} />{x}</label>)}</div></fieldset>}</section>}
        <section className="the-so"><h2>{way === "pickup" ? "Ai tới lấy?" : "Nhận rau ở đâu?"}</h2><div className="mt-4 grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Nơi nhận rau">{places.map(([k, l, t, I]) => <label key={k || "nha"} className="chon items-start py-3"><input type="radio" className="mt-0.5" name="chon-noi" checked={ship === k} onChange={() => setShip(k)} /><span className="flex-1"><span className="flex items-center gap-2 font-semibold"><I className="size-4.5 text-la" aria-hidden="true" />{l}</span><span className="phu block font-normal">{t}</span></span></label>)}</div>
          {more ? <ActionForm action={addAddress} className="hien-ra mt-4 grid gap-4 rounded-2xl bg-nen p-4" onDone={() => setMore(false)}><AddressFields districts={districts} /><div className="flex gap-2"><Submit className="nut">Lưu địa chỉ</Submit>{places.length > 0 && <button type="button" className="nut nut-vien" onClick={() => setMore(false)}>Thôi</button>}</div></ActionForm> : addresses.length < 5 && <button type="button" className="lien-nho mt-3" onClick={() => setMore(true)}><MapPinPlus className="size-5" aria-hidden="true" />Giao nơi khác</button>}</section>
        <section className="the-so"><div className="flex items-center justify-between"><h2>Rau đã chọn</h2><button type="button" className="lien-nho" onClick={moGio}>Sửa giỏ</button></div>{rounds.map((r) => { const mine = lines.filter((l) => l.round === r); return <div key={r} className="mt-3"><p className="chip">{mine[0].roundName}, giao {thuNgay(mine[0].deliverOn)}</p><ul className="divide-y divide-vien">{mine.map((l) => <li key={l.cropId} className="flex items-center gap-3 py-3"><CropPhoto id={l.cropId} photo={l.photo} className="size-14" /><span className="flex-1"><b className="font-semibold">{l.name}</b><span className="phu block text-sm">{soKg(l.kg)} × {tien(l.price)}</span></span><b className="tabular-nums">{tien(l.kg * l.price)}</b></li>)}</ul></div>; })}</section>
      </div>
      <ActionForm action={send} id="dat-don" hidden={{ ship, way }} className="the-so lg:sticky lg:top-24">
        {lines.map((l) => <input key={khoa(l)} type="hidden" name={`kg|${khoa(l)}`} value={l.kg} />)}{gio.dishes.map((d) => <input key={d} type="hidden" name="dish" value={d} />)}{gio.suggested.map((d) => <input key={d} type="hidden" name="suggested" value={d} />)}
        <h2>Tóm tắt</h2><dl className="mt-3 grid gap-2"><div className="flex justify-between"><dt className="text-mo">Tiền rau</dt><dd className="tabular-nums">{tien(total)}</dd></div><div className="flex justify-between"><dt className="text-mo">{way === "pickup" ? "Tự tới lấy" : `Phí giao, ${khu}`}</dt><dd className="tabular-nums">{phi ? tien(phi) : "Miễn phí"}</dd></div>{phi > 0 && cach.freeFrom > 0 && thieu > 0 && <p className="rounded-lg bg-non px-3 py-2 text-[15px] text-la-dam">Mua thêm {tien(thieu)} là được miễn phí giao{rounds.length > 1 ? " mỗi đơn" : ""}.</p>}<div className="flex justify-between border-t border-vien pt-3 text-xl font-bold"><dt>Tổng</dt><dd className="tabular-nums">{tien(total + phi)}</dd></div></dl>
        {credit > 0 && <label className="chon mt-4"><input type="checkbox" name="credit" defaultChecked />Trừ {tien(credit)} chợ đang hoàn cho bạn</label>}
        <label className="mt-4 block"><span className="nhan">Dặn người giao</span><input className="o" name="note" maxLength={200} defaultValue={note} placeholder="Ví dụ: gửi bác bảo vệ" /></label>
        <div className="mt-4"><Submit disabled={!ready && !ship} className="nut mui-ten min-h-14 w-full rounded-full text-lg">{rounds.length > 1 ? `Đặt trước ${rounds.length} đơn` : "Đặt trước"}</Submit></div>
        <p className="phu mt-3 flex gap-2 text-sm"><ShieldCheck className="size-5 shrink-0 text-la" aria-hidden="true" />Đặt xong có mã QR chuyển khoản. Chưa chuyển tiền tới giờ khóa thì đơn tự hủy, không mất gì.</p>
      </ActionForm>
    </div>
  );
}
