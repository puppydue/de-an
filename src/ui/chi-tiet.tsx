"use client";
/** Phần tương tác của trang chi tiết rau: ảnh, mua, hành trình của lứa, món nấu, hỏi đáp. */
import Stack from "./react-bits/Stack";
import { ArrowRight, BadgeCheck, CalendarClock, ChefHat, Droplets, Leaf, Lock, LockOpen, MapPin, Share2, ShieldCheck, ShoppingBasket, Sprout, Truck, Undo2, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState, ViewTransition } from "react";
import { askQuestion } from "@/app/hanh-dong";
import { diffDays, gioNgay, ngay, soKg, thuNgay, ThuNgay, tien } from "@/domain/dates";
import type { Story } from "@/services/shop";
import { SoNguoi } from "./bep";
import { ActionForm, Submit } from "./form";
import { bayVaoGio, khoa, maxOf, moGio, r1, Stepper, TimRau, useGio, type Hang } from "./gio";
import { DiaMon } from "./luong";
import { Photo } from "./photo";

export interface Anh1 { id: string; photo: string | null; label: string }
export function BoAnh({ list }: { list: Anh1[] }) {
  const [at, setAt] = useState(0), [zoom, setZoom] = useState(false), box = useRef<HTMLDialogElement>(null), a = list[at];
  return (
    <div data-hang className="lg:sticky lg:top-24">
      <button type="button" className="phong group relative block w-full overflow-clip rounded-3xl" aria-label={`Phóng to ảnh: ${a.label}`} onClick={() => { setZoom(true); box.current?.showModal(); }}><ViewTransition name={`rau-${list[0].id}`} share="anh-di"><span className="block"><Photo key={a.id + a.photo} id={a.id} photo={a.photo} priority className="aspect-[4/3] w-full" sizes="(min-width: 1024px) 660px, 100vw" /></span></ViewTransition><span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-sm font-medium">{a.label}</span></button>
      {list.length > 1 && <ul className="mt-3 flex gap-2.5 overflow-x-auto p-0.5">{list.map((x, i) => <li key={x.id + x.photo}><button type="button" aria-label={`Xem ảnh: ${x.label}`} aria-pressed={i === at} onClick={() => setAt(i)} className="block rounded-2xl p-0.5 ring-2 ring-transparent transition aria-pressed:ring-la"><Photo id={x.id} photo={x.photo} decorative className="size-18 rounded-[14px] sm:size-22" /></button></li>)}</ul>}
      <dialog ref={box} aria-label={a.label} onClose={() => setZoom(false)} onClick={() => box.current?.close()} className="m-auto w-[min(1100px,96vw)] max-w-none overflow-visible bg-transparent backdrop:bg-black/80">{zoom && <><Photo id={a.id} photo={a.photo} className="aspect-[4/3] max-h-[88dvh] w-full rounded-3xl" sizes="1100px" /><button type="button" aria-label="Đóng ảnh" className="absolute top-3 right-3 grid size-12 place-items-center rounded-full bg-white"><X className="size-6" aria-hidden="true" /></button></>}</dialog>
    </div>
  );
}
/** Khối mua: chọn kg, thấy tiền ngay, thêm vào giỏ. Điện thoại có thêm thanh mua dính đáy. */
export function MuaRau({ name, rounds, fav, guest }: { name: string; rounds: Hang[]; fav: boolean; guest: boolean }) {
  const open = rounds.filter((r) => maxOf(r.left) > 0), [pick, setPick] = useState(open[0]?.round ?? ""), h = open.find((r) => r.round === pick) ?? open[0], [kg, setKg] = useState(h ? Math.min(1, maxOf(h.left)) : 0), { gio, set } = useGio(), [copied, setCopied] = useState(false);
  const share = async () => { const url = location.href; try { if (navigator.share) await navigator.share({ title: name, url }); else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } } catch { /* khách đóng bảng chia sẻ */ } };
  const tools = <div className="flex gap-2"><TimRau cropId={rounds[0]?.cropId ?? ""} name={name} on={fav} guest={guest} className="ring-1 ring-vien !shadow-none" /><button type="button" onClick={share} aria-label="Chia sẻ" className="nhun grid size-11 place-items-center rounded-full bg-white text-la-dam ring-1 ring-vien"><Share2 className="size-5" aria-hidden="true" /></button>{copied && <span role="status" className="self-center text-sm font-medium text-la">Đã chép đường dẫn</span>}</div>;
  if (!h) return <div className="grid gap-4"><p className="rounded-2xl bg-nen p-4 font-medium">{rounds.length ? "Đợt này đã hết chỗ đặt." : "Chưa mở đặt cho loại rau này."}</p>{rounds.length > 0 && tools}</div>;
  const have = gio.kg[khoa(h)] ?? 0, max = maxOf(h.left), room = Math.max(0, r1(max - have)), n = Math.min(kg, room || max), add = () => { bayVaoGio(document.querySelector(".phong")); set(khoa(h), Math.min(max, r1(have + n))); };
  return (
    <div className="grid gap-4">
      {open.length > 1 && <fieldset className="flex flex-wrap gap-2"><legend className="nhan">Nhận ngày nào?</legend>{open.map((r) => <button key={r.round} type="button" aria-pressed={r.round === h.round} onClick={() => { setPick(r.round); setKg(Math.min(1, maxOf(r.left))); }} className="kieu">{ThuNgay(r.deliverOn)}</button>)}</fieldset>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3"><Stepper label={name.toLowerCase()} value={n} max={room || max} onChange={(x) => setKg(Math.max(0.5, x))} /><div className="flex flex-wrap gap-2" role="group" aria-label="Chọn nhanh số kg">{[0.5, 1, 2, 3].filter((x) => x <= max).map((x) => <button key={x} type="button" aria-pressed={n === x} onClick={() => setKg(x)} className="kieu px-3.5">{soKg(x)}</button>)}</div></div>
      <div className="flex flex-wrap items-center gap-3"><button type="button" className="nut min-h-14 flex-1 rounded-full text-lg" disabled={!room} onClick={add}><ShoppingBasket className="size-5" aria-hidden="true" />{room ? <span>Thêm vào giỏ, <span key={n} className="so-lat inline-block tabular-nums">{tien(n * h.price)}</span></span> : "Giỏ đã lấy hết phần còn lại"}</button>{tools}</div>
      {have > 0 && <button type="button" onClick={moGio} className="hien-ra flex min-h-12 items-center justify-between rounded-2xl bg-non px-4 font-semibold text-la-dam">Đang có {soKg(have)} trong giỏ<span className="flex items-center gap-1.5">Mở giỏ<ArrowRight className="size-5" aria-hidden="true" /></span></button>}
      <ul className="grid gap-2.5 border-t border-vien pt-4 text-[15px]"><li className="flex gap-3"><Truck className="size-5 shrink-0 text-la" aria-hidden="true" />Hái và giao tận nhà {thuNgay(h.deliverOn)}</li><li className="flex gap-3"><Undo2 className="size-5 shrink-0 text-la" aria-hidden="true" />Hủy miễn phí tới {gioNgay(h.lockAt)}</li><li className="flex gap-3"><ShieldCheck className="size-5 shrink-0 text-la" aria-hidden="true" />Thiếu rau hoặc rau hỏng thì hoàn tiền phần đó</li></ul>
      <div className="mua-nhanh thanh-gio fixed inset-x-0 bottom-0 z-20 flex items-center gap-3 border-t border-vien bg-white px-4 pt-2.5 pb-[calc(.65rem+env(safe-area-inset-bottom))] lg:hidden"><p className="flex-1 leading-tight"><span className="phu block text-sm">{name}, {soKg(n)}</span><b className="text-xl tabular-nums">{tien(n * h.price)}</b></p><button type="button" className="nut rounded-full" disabled={!room} onClick={add} aria-label={`Thêm ${soKg(n)} ${name.toLowerCase()} vào giỏ`}>Thêm vào giỏ</button></div>
    </div>
  );
}

/** Sổ thật của từng lứa: khách bấm chọn lứa, thấy ngày gieo, lần phun, ngày hết cách ly. */
export function SoLua({ beds, today }: { beds: Story["beds"]; today: string }) {
  const [id, setId] = useState(beds[0]?.id), b = beds.find((x) => x.id === id) ?? beds[0];
  if (!b) return <p className="rounded-3xl bg-white p-6 text-mo ring-1 ring-vien">Hiện chưa có lứa nào trên luống nên chưa có sổ để xem.</p>;
  const total = Math.max(1, diffDays(b.to, b.sownOn)), x = (d: string) => Math.max(0, Math.min(100, (diffDays(d, b.sownOn) / total) * 100)), locked = b.clearOn !== null && b.clearOn > today, moc: [string, string, string][] = [["Gieo", b.sownOn, "bg-dat"], ...b.sprays.map((s): [string, string, string] => ["Phun thuốc", s.on, "bg-ot"]), ["Hái từ", b.from, "bg-la"]];
  return (
    <div>{beds.length > 1 && <div role="group" aria-label="Chọn lứa" className="mb-5 flex gap-2 overflow-x-auto py-1">{beds.map((y) => <button key={y.id} type="button" aria-pressed={y.id === b.id} onClick={() => setId(y.id)} className="kieu shrink-0">{y.coop.name.replace(/^HTX (Rau an toàn |rau )?/i, "")}, gieo {ngay(y.sownOn)}</button>)}</div>}
      <div key={b.id} className="hien-ra grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="rounded-3xl bg-white p-5 ring-1 ring-vien sm:p-7">
          <div className="flex items-center gap-4"><span className="grid size-16 shrink-0 place-items-center rounded-full bg-non text-la"><Sprout className="lay size-8" aria-hidden="true" /></span><div><p className="phu">Gieo ngày {ngay(b.sownOn)}, tới nay</p><p className="font-dau text-3xl leading-none font-black">{diffDays(today, b.sownOn)} ngày tuổi</p></div></div>
          <div className="relative mt-9 mb-14"><div className="h-3 overflow-clip rounded-full bg-non"><i className="thanh-moc block h-full rounded-full bg-[#e0a800]" style={{ width: `${x(today)}%` }} /></div>{moc.map(([t, d, c], i) => <span key={t + d + i} className="absolute top-0" style={{ left: `${x(d)}%` }}><i className={`absolute -top-1 -left-2.5 size-5 rounded-full ring-4 ring-white ${c}`} /><span className={`absolute top-6 text-sm leading-tight whitespace-nowrap ${x(d) > 78 ? "right-0 translate-x-2 text-right" : x(d) < 12 ? "-left-2" : "-translate-x-1/2 text-center"} ${b.sprays.length > 1 && t === "Phun thuốc" && i > 1 ? "hidden" : ""}`}><b className="block font-semibold">{t}</b><span className="text-mo">{ngay(d)}</span></span></span>)}</div>
          <div className={`flex items-start gap-3 rounded-2xl p-4 ${locked ? "bg-[#fbe6e4] text-[#8f1c15]" : "bg-non text-la-dam"}`}>{locked ? <Lock className="size-6 shrink-0" aria-hidden="true" /> : <LockOpen className="size-6 shrink-0" aria-hidden="true" />}<p>{locked ? <><b>Đang cách ly thuốc tới {ngay(b.clearOn!)}.</b> Máy khóa, trước ngày đó không ai hái được.</> : b.sprays.length ? <><b>Đã hết cách ly từ {ngay(b.clearOn!)}.</b> Phun {b.sprays.map((s) => `${s.name} ngày ${ngay(s.on)}, cách ly ${s.days} ngày`).join("; ")}.</> : <><b>Sổ chưa ghi lần phun thuốc nào.</b> Nếu có phun, nông hộ phải ghi và máy sẽ khóa ngày hái.</>}</p></div>
          <ul className="mt-5 grid grid-cols-3 gap-3 text-center">{([[Droplets, b.water, "Lần tưới"], [Leaf, b.feed, "Lần bón"], [CalendarClock, b.notes, "Dòng trong sổ"]] as const).map(([I, n, l]) => <li key={l} className="rounded-2xl bg-nen px-2 py-3"><I className="mx-auto size-5 text-la" aria-hidden="true" /><b className="mt-1 block text-xl leading-none">{n}</b><span className="phu text-sm">{l}</span></li>)}</ul>
          {b.lastLog && <p className="phu mt-3 text-sm">Nông hộ ghi sổ gần nhất ngày {ngay(b.lastLog)}.</p>}
        </div>
        <aside className="overflow-clip rounded-3xl bg-rung text-white"><Photo id="vuon" photo={b.coop.photo} decorative className="aspect-[5/3] w-full" sizes="330px" /><div className="p-5"><h3 className="font-dau text-2xl font-extrabold">{b.coop.name}</h3><p className="mt-2 flex gap-2 text-white/85"><MapPin className="mt-0.5 size-5 shrink-0" aria-hidden="true" />{b.coop.address}</p>{b.coop.certificate && <p className="mt-2 flex gap-2"><BadgeCheck className="mt-0.5 size-5 shrink-0 text-ma" aria-hidden="true" /><span>{b.coop.certificate}<span className="block text-sm text-white/75">HTX tự khai, chợ chưa kiểm tra với nơi cấp</span></span></p>}{!b.coop.photo && <p className="mt-2 text-sm text-white/75">Ảnh minh họa, HTX chưa gửi ảnh vườn.</p>}<Link href="/hop-tac-xa" className="nut nut-mo mt-4 w-full">Xem các hợp tác xã</Link></div></aside>
      </div></div>
  );
}

export interface MonNau { id: string; name: string; photo: string | null; hasPhoto: boolean; cropId: string; tags: string[]; minutes: number; level: string; grams: number; needs: string[]; intro: string }
const KIEU: [string, string, (d: MonNau) => boolean][] = [["nhanh", "Dưới 20 phút", (d) => d.minutes <= 20], ["canh", "Có nước", (d) => d.tags.some((t) => /canh|lẩu/.test(t))], ["xao", "Xào, luộc", (d) => d.tags.some((t) => /xào|luộc/.test(t))], ["chay", "Chay", (d) => d.tags.includes("chay")]];
/** Gợi ý món gọn: một món lớn, đổi theo kiểu ăn và số người, cho luôn số rau cần vào giỏ. */
export function NauVoi({ crop, dishes, hang, people }: { crop: string; dishes: MonNau[]; hang: Hang | null; people: number }) {
  const [kind, setKind] = useState<string | null>(null), [at, setAt] = useState((dishes.find((x) => x.photo || x.hasPhoto) ?? dishes[0])?.id), [size, setSize] = useState(people), { gio, set, addDishes } = useGio(), kinds = KIEU.filter(([, , f]) => dishes.some(f) && !dishes.every(f)), list = dishes.filter(KIEU.find(([k]) => k === kind)?.[2] ?? (() => true)), d = list.find((x) => x.id === at) ?? list[0], kg = Math.ceil((d.grams * size) / 100) / 10, have = hang ? gio.kg[khoa(hang)] ?? 0 : 0, enough = have >= kg, [dau, setDau] = useState<string | null>(null), coAnh = list.filter((x) => x.photo || x.hasPhoto), anh = [...coAnh.filter((x) => x.id === dau), ...coAnh.filter((x) => x.id !== dau)].slice(0, 5);
  return (
    <div data-hang className="grid overflow-clip rounded-3xl bg-white ring-1 ring-vien lg:grid-cols-[1.1fr_1fr]">
      {anh.length > 2 ? <div className="grid place-items-center overflow-clip bg-non px-8 py-12 sm:px-14"><div className="aspect-[4/3] w-full max-w-md text-la"><Stack key={`${kind ?? "het"}|${dau ?? ""}`} layout="pile" visible={3} radius={18} frame={6} frameColor="#fff" shadow={false} className="chong-anh" sendToBackOnClick onChange={(i) => setAt(anh[i].id)} cards={anh.map((x) => <figure key={x.id} className="relative size-full"><Photo id={x.id} photo={x.photo} className="size-full" sizes="460px" /><figcaption className="absolute bottom-2 left-2 rounded-full bg-white px-3 py-1 text-sm font-semibold text-muc">{x.name}</figcaption></figure>)} /></div><p className="phu mt-8 text-center text-sm">Vuốt hoặc bấm vào ảnh để đổi món</p></div>
        : <div className="relative min-h-64">{d.photo || d.hasPhoto ? <Photo key={d.id} id={d.id} photo={d.photo} className="hien-ra !absolute inset-0 size-full" sizes="(min-width: 1024px) 620px, 100vw" /> : <DiaMon key={d.id} crop={d.cropId} tags={d.tags} className="!absolute inset-0 size-full" />}</div>}
      <div className="p-5 sm:p-8">
        {kinds.length > 0 && <div role="group" aria-label="Nhà mình muốn ăn kiểu gì" className="mb-5 flex flex-wrap gap-2">{kinds.map(([k, l]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(kind === k ? null : k); setDau(null); }} className="kieu">{l}</button>)}</div>}
        <div key={d.id} className="hien-ra"><h3 className="font-dau text-3xl leading-tight font-extrabold sm:text-4xl">{d.name}</h3><p className="mt-1.5 text-mo">{d.intro}</p><p className="mt-3 flex flex-wrap gap-2"><span className="chip">{d.minutes} phút</span><span className="chip">{d.level}</span></p>{d.needs.length > 0 && <p className="mt-3 text-[15px]">Tự mua thêm: {d.needs.slice(0, 5).join(", ")}.</p>}</div>
        <div className="mt-5 flex flex-wrap items-center gap-4 rounded-2xl bg-nen p-3"><SoNguoi value={size} onChange={setSize} /><p className="leading-tight">Cần <b key={kg} className="so-lat inline-block text-xl">{soKg(kg)}</b><span className="phu block text-sm">{crop}</span></p></div>
        <div className="mt-4 flex flex-wrap gap-2">{hang && maxOf(hang.left) > 0 && <button type="button" className="nut flex-1 rounded-full" disabled={enough} onClick={(e) => { bayVaoGio(e.currentTarget); set(khoa(hang), Math.min(maxOf(hang.left), kg)); addDishes([d.id], [d.id]); }}>{enough ? "Giỏ đã đủ rau cho món này" : `Lấy đủ ${soKg(kg)} vào giỏ`}</button>}<Link href={`/mon/${d.id}?nguoi=${size}`} className="nut nut-vien flex-1 rounded-full"><ChefHat className="size-5" aria-hidden="true" />Xem cách nấu</Link></div>
        {list.length > 1 && <div className="mt-6 border-t border-vien pt-4"><p className="phu mb-2 text-sm">{list.length - 1} món khác</p><ul className="flex flex-wrap gap-2">{list.filter((x) => x.id !== d.id).slice(0, 6).map((x) => <li key={x.id}><button type="button" className="kieu" onClick={() => { setAt(x.id); setDau(x.id); }}>{x.name}</button></li>)}</ul></div>}
      </div>
    </div>
  );
}
export function HoiDap({ cropId, list, guest }: { cropId: string; list: Story["questions"]; guest: boolean }) {
  const [ask, setAsk] = useState(false);
  return <div><ul className="grid gap-3">{list.map((q) => <li key={q.id} className="rounded-3xl bg-white p-5 ring-1 ring-vien"><p className="font-semibold">{q.body}</p><p className="phu text-sm">Khách ở {q.from}, {ngay(q.on)}</p><p className="mt-3 rounded-2xl bg-nen p-4"><b className="block text-la">{q.by}</b>{q.answer}</p></li>)}</ul>{!list.length && <p className="text-mo">Chưa ai hỏi về loại rau này.</p>}
    {guest ? <Link href="/dang-nhap" className="nut nut-vien mt-4">Đăng nhập để hỏi</Link> : ask ? <ActionForm action={askQuestion} hidden={{ crop: cropId }} reset className="hien-ra mt-4 grid gap-3 rounded-3xl bg-white p-5 ring-1 ring-vien"><label><span className="nhan">Bạn muốn hỏi gì?</span><textarea className="o" name="body" rows={3} required minLength={8} maxLength={300} placeholder="Ví dụ: rau này hái buổi sáng hay chiều?" /></label><p className="phu text-sm">HTX hoặc chợ trả lời. Câu hỏi hiện kèm tên quận, không hiện tên bạn.</p><Submit className="nut">Gửi câu hỏi</Submit></ActionForm> : <button type="button" className="nut nut-vien mt-4" onClick={() => setAsk(true)}>Hỏi hợp tác xã</button>}</div>;
}
