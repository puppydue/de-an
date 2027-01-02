"use client";
/** Màn hình của người giao: chữ to, một tay bấm được. Mỗi lúc chỉ mở một giỏ. */
import { Camera, Check, LocateFixed, MapPin, Navigation, Phone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { giaoHang } from "@/app/hanh-dong";
import { FAIL_REASONS, SHIP_LABEL } from "@/domain/giao-hang";
import type { CourierView } from "@/services/delivery";
import { Photo } from "./photo";
import { shrink } from "./photo-input";
type Stop = CourierView["stops"][number];
const mapLink = (s: Stop) => `https://www.google.com/maps/dir/?api=1&destination=${s.at ? `${s.at.lat},${s.at.lng}` : encodeURIComponent(`${s.address}, Đà Nẵng`)}`;

export function NguoiGiao({ token, v }: { token: string; v: CourierView }) {
  const [msg, setMsg] = useState<{ t: string; hong?: boolean } | null>(null), [busy, go] = useTransition(), router = useRouter(), [hong, setHong] = useState<string | null>(null), [gps, setGps] = useState<"tat" | "bat" | "loi">("tat"), [mo, setMo] = useState<string | null>(null), last = useRef(0);
  const wait = v.stops.filter((s) => s.status === "waiting"), road = v.stops.filter((s) => ["picked", "moving", "failed"].includes(s.status)), done = v.stops.filter((s) => ["delivered", "returned"].includes(s.status)), on = road.find((s) => s.status === "moving"), open = on?.id ?? mo ?? road.find((s) => s.status === "picked")?.id;
  const act = (id: string, viec: string, more: { reason?: string; photo?: string } = {}) => go(async () => { const r = await giaoHang(token, { id, act: viec, ...more }); setMsg(r.error ? { t: r.error, hong: true } : { t: r.ok ?? "" }); if (!r.error) { setHong(null); setMo(null); router.refresh(); window.scrollTo({ top: 0, behavior: "smooth" }); } });
  useEffect(() => {
    if (gps !== "bat" || !road.length) return;
    const w = navigator.geolocation.watchPosition((p) => { if (Date.now() - last.current < 12000) return; last.current = Date.now(); void fetch("/api/vi-tri", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, lat: p.coords.latitude, lng: p.coords.longitude }) }).catch(() => undefined); }, () => setGps("loi"), { enableHighAccuracy: true, maximumAge: 10000 });
    return () => navigator.geolocation.clearWatch(w);
  }, [gps, road.length, token]);
  const xong = async (id: string, f?: File) => { let photo: string | undefined; if (f) try { photo = await shrink(f); } catch { setMsg({ t: "Không đọc được ảnh, bạn chụp lại nhé.", hong: true }); return; } act(id, "xong", { photo }); };
  return (
    <div className="grid gap-5">
      <div className="giao-dem"><b>{done.filter((s) => s.status === "delivered").length}</b><span>trên {v.stops.length} giỏ<br />đã giao</span><i><i style={{ width: `${v.stops.length ? (done.length / v.stops.length) * 100 : 0}%` }} /></i></div>
      <p role="status" className={msg ? `rounded-lg px-4 py-3 font-semibold ${msg.hong ? "bg-[#fbe6e4] text-[#8f1c15]" : "bg-non text-la-dam"}` : "sr-only"}>{msg?.t}</p>
      {road.length > 0 && <button type="button" className={`nut w-full ${gps === "bat" ? "nut-chon" : "nut-vien"}`} aria-pressed={gps === "bat"} onClick={() => setGps(gps === "bat" ? "tat" : "geolocation" in navigator ? "bat" : "loi")}><LocateFixed className="size-5" aria-hidden="true" />{gps === "bat" ? "Đang cho khách thấy xe" : "Cho khách thấy xe đang ở đâu"}</button>}{gps === "loi" && <p className="phu -mt-3 text-sm">Điện thoại chưa cho lấy vị trí. Vẫn giao bình thường, khách chỉ không thấy xe trên bản đồ.</p>}
      {wait.length > 0 && <section className="giao-lay"><h2>Lấy {wait.length} giỏ ở {v.hub.name}</h2><p>{v.hub.address}</p><ul>{wait.map((s) => <li key={s.id}><span><b>{s.name}</b> {s.items.join(", ")}</span><small>{s.order}</small></li>)}</ul><button type="button" disabled={busy} className="nut nut-ma min-h-15 w-full text-xl" onClick={() => act("", "lay-het")}>Đã lấy hết</button></section>}
      {road.length > 0 && <section><h2 className="mb-3">Đang mang theo</h2><ul className="grid gap-3">{road.map((s) => <li key={s.id} className="giao-cho" data-mo={s.id === open || undefined} data-di={s.status === "moving" || undefined}>
        <button type="button" className="giao-ten" aria-expanded={s.id === open} onClick={() => setMo(s.id)}><span><b>{s.name}</b><span>{s.address}</span></span>{s.status !== "picked" && <small className={s.status === "failed" ? "!bg-ot !text-white" : ""}>{s.status === "moving" ? "Đang tới" : SHIP_LABEL[s.status]}</small>}</button>
        {s.id === open && <div className="grid gap-3 px-4 pb-4"><p>{s.items.join(", ")}{s.slot ? <><br />Hẹn {s.slot}</> : ""}</p>{s.note && <p className="rounded-lg bg-[#fff3c4] px-3 py-2 font-semibold text-muc">{s.note}</p>}{s.gate && <Photo id="cong" photo={null} src={`/giao/${token}/cong/${s.id}`} className="aspect-[16/10] w-full rounded-lg" sizes="600px" />}
          <div className="grid grid-cols-2 gap-2">{s.phone && <a className="nut nut-vien" href={`tel:${s.phone}`}><Phone className="size-5" aria-hidden="true" />Gọi</a>}<a className="nut nut-vien" href={mapLink(s)} target="_blank" rel="noreferrer"><Navigation className="size-5" aria-hidden="true" />Chỉ đường</a></div>
          {s.status !== "moving" ? <button type="button" disabled={busy} className="nut min-h-15 w-full text-xl" onClick={() => act(s.id, "di")}><MapPin className="size-6" aria-hidden="true" />Đi tới nhà này</button> : <><label className="nut min-h-15 w-full cursor-pointer text-xl has-focus-visible:outline-3"><Camera className="size-6" aria-hidden="true" />{busy ? "Đang gửi…" : "Chụp ảnh, giao xong"}<input type="file" accept="image/*" capture="environment" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) void xong(s.id, f); }} /></label><button type="button" disabled={busy} className="nut nut-vien w-full" onClick={() => void xong(s.id)}><Check className="size-5" aria-hidden="true" />Giao xong, không chụp</button></>}
          {hong === s.id ? <div className="grid gap-2"><p className="font-semibold">Vì sao chưa giao được?</p>{FAIL_REASONS.map((r) => <button key={r} type="button" disabled={busy} className="nut nut-vien justify-start" onClick={() => act(s.id, "hong", { reason: r })}>{r}</button>)}</div> : s.status !== "failed" && <button type="button" className="lien-nho justify-self-center" onClick={() => setHong(s.id)}>Không giao được</button>}</div>}</li>)}</ul></section>}
      {!wait.length && !road.length && <p className="rounded-xl bg-white p-8 text-center text-lg font-semibold">{done.length ? "Xong hết giỏ rồi. Cảm ơn bạn!" : "Hôm nay chưa có giỏ nào."}</p>}
      {done.length > 0 && <details><summary className="flex min-h-11 items-center font-semibold">Đã xong {done.length} giỏ</summary><ul className="divide-y divide-vien">{done.map((s) => <li key={s.id} className="flex justify-between gap-3 py-2.5"><span>{s.order}, {s.district}</span><span className="phu">{SHIP_LABEL[s.status]}</span></li>)}</ul></details>}</div>
  );
}
