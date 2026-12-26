"use client";
/** Trang Cách hoạt động: người xem giữ thử một phần rau, rồi đi theo chính bó rau đó từ luống tới mâm cơm. Sợi lạt vẽ dần theo tay cuộn. */
import { Minus, Plus, RotateCcw } from "lucide-react";
import Link from "next/link";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { soKg, tien } from "@/domain/dates";
import { matchOrders, type MatchBasket } from "@/domain/matching";
import { doDai, duongLat, luaNgay, type Neo } from "@/domain/soi-lat";
import { DienThoai } from "./dien-thoai";
import { ChuHien } from "./hien";
import { BoRau } from "./logo";
import { Photo } from "./photo";

export interface RauThu { id: string; name: string; photo: string | null; price: number; mon: { id: string; name: string; coAnh: boolean }[] }
interface Phan { rau: RauThu; kg: number; giu: boolean }
const Bo = createContext<{ p: Phan; dat: (p: Partial<Phan>) => void }>(null!);
const cuon = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Sợi lạt: nối các chỗ có data-lat trong trang, dài ra theo tay cuộn. */
function SoiLat({ goc }: { goc: RefObject<HTMLDivElement | null> }) {
  const net = useRef<SVGPathElement>(null), xoan = useRef<SVGPathElement>(null), [kt, setKt] = useState({ w: 0, h: 0, d: "" });
  useEffect(() => {
    const el = goc.current!, tinh = () => { const g = el.getBoundingClientRect(), hep = g.width < 1024, ds: Neo[] = [...el.querySelectorAll<HTMLElement>("[data-lat]")].map((e) => { const r = e.getBoundingClientRect(), [x, y, v] = (hep ? e.dataset.latHep ?? e.dataset.lat! : e.dataset.lat!).split(" ").map(Number); return { x: r.left - g.left + r.width * x, y: r.top - g.top + r.height * y, vong: v || undefined }; }); setKt({ w: g.width, h: g.height, d: duongLat(ds) }); };
    tinh(); const o = new ResizeObserver(tinh); o.observe(el); return () => o.disconnect();
  }, [goc]);
  useEffect(() => {
    const p = net.current; if (!p || !kt.d) return;
    const dai = p.getTotalLength(), n = 700, bang: { y: number; dai: number }[] = []; let sau = -1; for (let i = 0; i <= n; i++) { const l = (dai * i) / n, y = p.getPointAtLength(l).y; if (y >= sau) sau = y; bang.push({ y: sau, dai: l }); }
    p.style.strokeDasharray = `${dai} ${dai}`; if (cuon()) { p.style.strokeDashoffset = "0"; return; }
    let raf = 0, cu = 0; const chay = () => { const dich = doDai(bang, innerHeight * 0.72 - goc.current!.getBoundingClientRect().top); cu += (dich - cu) * 0.14; if (Math.abs(dich - cu) < 0.6) cu = dich; p.style.strokeDashoffset = String(dai - cu); raf = cu === dich ? 0 : requestAnimationFrame(chay); }, goi = () => { raf ||= requestAnimationFrame(chay); };
    goi(); addEventListener("scroll", goi, { passive: true }); return () => { removeEventListener("scroll", goi); cancelAnimationFrame(raf); };
  }, [kt, goc]);
  return <svg className="soi-lat" width={kt.w} height={kt.h} aria-hidden="true"><defs><mask id="lat-che" maskUnits="userSpaceOnUse" x="0" y="0" width={kt.w} height={kt.h}><path ref={net} d={kt.d} fill="none" stroke="#fff" strokeWidth="16" strokeLinecap="round" /></mask></defs><g mask="url(#lat-che)"><path d={kt.d} fill="none" stroke="var(--color-den)" strokeWidth="11" strokeLinecap="round" /><path ref={xoan} d={kt.d} fill="none" stroke="#fff" strokeOpacity=".34" strokeWidth="11" strokeDasharray="2.5 11" /></g></svg>;
}
/** Phần trăm đã cuộn qua một đoạn dính. */
function useDoan(): [RefObject<HTMLElement | null>, number] {
  const ref = useRef<HTMLElement>(null), [p, setP] = useState(0);
  useEffect(() => { let raf = 0; const f = () => { raf = 0; const r = ref.current!.getBoundingClientRect(); setP(Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)))); }, g = () => { raf ||= requestAnimationFrame(f); }; f(); addEventListener("scroll", g, { passive: true }); addEventListener("resize", g); return () => { removeEventListener("scroll", g); removeEventListener("resize", g); cancelAnimationFrame(raf); }; }, []);
  return [ref, p];
}

const HINH = [["nay-mam", 0], ["cay-con", 4], ["cay-non", 9], ["vuon", 17]] as const;
/** Cuộn là ngày trôi: rau lớn dần, phun thuốc thì khóa, đủ ngày mới mở. */
function RauLon() {
  const [ref, p] = useDoan(), l = luaNgay(p), at = HINH.reduce((a, [, n], i) => (l.ngay >= n ? i : a), 0);
  return (
    <section ref={ref} className="doan-lon"><i className="neo" style={{ top: "12%" }} data-lat=".93 0" data-lat-hep=".975 0" /><i className="neo" style={{ top: "94%" }} data-lat=".93 0" data-lat-hep=".975 0" /><div className="doan-dinh">{HINH.map(([id], i) => <span key={id} className="lon-hinh" data-dang={i === at || undefined}><Photo id={id} decorative className="!absolute inset-0 size-full" sizes="100vw" /></span>)}<span className="lon-che" data-khoa={l.khoa || undefined} />
      <div className="khung lon-chu"><p className="lon-ngay" aria-hidden="true"><small>Ngày</small>{l.ngay}</p>
        <div className="lon-loi">{([["Bà con gieo, ghi một dòng sổ", "Từ hôm đó máy biết rau mấy ngày tuổi, và đoán ngày hái theo nhiệt độ mỗi sáng.", !l.khoa && l.ngay < 12], [`Vừa phun thuốc, khóa ${l.con || 7} ngày`, "Số ngày cách ly in trên nhãn. Chưa đủ ngày thì không ai bấm hái được, kể cả hợp tác xã.", l.khoa], ["Hết cách ly, rau lớn tiếp", "Cả nhà bắt đầu thấy rau trên chợ: còn mấy ký, hái hôm nào.", !l.khoa && l.ngay >= 19 && !l.haiDuoc], ["Tới lứa, chờ người đặt", "Rau đủ lớn vẫn đứng trên luống. Có đơn mới hái.", l.haiDuoc]] as const).map(([t, d, on]) => <div key={t.slice(0, 8)} data-dang={on || undefined} aria-hidden={!on}><h2>{t}</h2><p>{d}</p></div>)}</div>
        <div className="lon-thuoc" aria-hidden="true"><span className="lon-cach" /><i style={{ width: `${(l.ngay / 28) * 100}%` }} /></div></div></div></section>
  );
}

/** Giữ thử một phần: luống có 24 cây, giữ bao nhiêu thì ngần ấy cây có dây buộc. */
function GiuPhan({ rau }: { rau: RauThu[] }) {
  const { p, dat } = useContext(Bo), cay = Math.round(p.kg * 4), doi = (d: number) => dat({ kg: Math.min(4, Math.max(0.5, p.kg + d)), giu: false });
  return (
    <section className="giu-phan"><div className="khung grid gap-10 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center lg:gap-20 lg:py-32">
      <div><ChuHien className="tieu-de">Giữ thử một phần nghe</ChuHien><p className="mt-4 max-w-md text-xl">Chọn loại rau, chọn mấy ký. Lát nữa bạn đi theo đúng bó này.</p>
        <div role="group" aria-label="Loại rau" className="mt-8 flex flex-wrap gap-2.5">{rau.map((r) => <button key={r.id} type="button" className="chon-rau" aria-pressed={r.id === p.rau.id} onClick={() => dat({ rau: r, giu: false })}><Photo id={r.id} photo={r.photo} decorative className="size-12 shrink-0 rounded-full" sizes="48px" />{r.name}</button>)}</div>
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-5"><div className="flex items-center gap-3"><button type="button" className="nut-tron" aria-label="Bớt nửa ký" disabled={p.kg <= 0.5} onClick={() => doi(-0.5)}><Minus /></button><output className="so-ky">{soKg(p.kg)}</output><button type="button" className="nut-tron" aria-label="Thêm nửa ký" disabled={p.kg >= 4} onClick={() => doi(0.5)}><Plus /></button></div><p className="tem-gia"><b>{tien(p.kg * p.rau.price)}</b><small>{tien(p.rau.price)} một ký</small></p></div>
        <button type="button" className="nut mt-8 px-8 text-lg" aria-pressed={p.giu} onClick={() => dat({ giu: true })}>{p.giu ? "Đã buộc lạt giữ phần" : "Giữ phần này"}</button><p className="mt-3 text-[15px]" role="status">{p.giu ? "Cuộn tiếp xem bó rau của bạn đi đâu." : "Bấm thử thôi, chưa tính tiền."}</p></div>
      <div className="luong-giu" data-giu={p.giu || undefined} data-lat=".97 .3 24" data-lat-hep=".96 .3 14"><ul aria-hidden="true">{Array.from({ length: 24 }, (_, i) => { const minh = [7, 8, 13, 14, 9, 15, 6, 12, 1, 2, 19, 20, 3, 21, 10, 16].slice(0, cay).includes(i); return <li key={i} data-minh={minh || undefined} style={{ transitionDelay: `${i * 14}ms` }}><Photo id={p.rau.id} photo={p.rau.photo} decorative className="size-full" sizes="120px" />{minh && <BoRau className="buoc" lat="#ffd326" />}</li>; })}</ul><p>{p.giu ? `${soKg(p.kg)} ${p.rau.name.toLowerCase()} của bạn đang đứng trên luống` : "Mỗi ô là 250 g rau"}</p></div></div></section>
  );
}

const NHA = ["Nhà Lan", "Nhà Huệ", "Nhà Sim", "Bạn", "Nhà Cúc", "Nhà Bách", "Nhà Đào", "Nhà Thảo"], DON = [3, 2, 2.5, 0, 1.5, 3, 2, 1];
/** Tới giờ khóa: tám giỏ chạy về hai HTX. Chạy đúng luật chia đơn của chợ, không dựng sẵn kết quả. */
function ChiaDon({ htx }: { htx: string[] }) {
  const { p } = useContext(Bo), [buoc, setBuoc] = useState(0), box = useRef<HTMLDivElement>(null), ten = htx.length > 1 ? htx : ["HTX La Hường", "HTX Túy Loan"];
  const kq = useMemo(() => { const gio: MatchBasket[] = NHA.map((n, i) => ({ id: n, items: [{ itemId: n, cropId: "r", kg: DON[i] || p.kg }] })); return matchOrders([{ id: "a", cooperativeId: "0", cropId: "r", sellableKg: 14, harvestTo: "2026-01-02" }, { id: "b", cooperativeId: "1", cropId: "r", sellableKg: 9, harvestTo: "2026-01-02" }], gio, { cooperative: (c) => ten[Number(c)], crop: () => p.rau.name }); }, [p.kg, p.rau, ten]);
  useEffect(() => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setBuoc((b) => b || 1); o.disconnect(); } }, { threshold: 0.45 }); o.observe(box.current!); return () => o.disconnect(); }, []);
  useEffect(() => { if (!buoc || buoc > NHA.length) return; const t = setTimeout(() => setBuoc(buoc + 1), cuon() ? 0 : 420); return () => clearTimeout(t); }, [buoc]);
  const cua = (n: string) => kq.allocations.find((a) => a.basketId === n), minh = cua("Bạn"), kgGio = (n: string, i: number) => DON[i] || p.kg;
  const the = (n: string, i: number) => <li key={n} className="gio-nho" data-minh={n === "Bạn" || undefined}><b>{n}</b>{soKg(kgGio(n, i))}</li>;
  return (
    <section className="chia-don"><i className="neo" style={{ top: "14%" }} data-lat=".93 0" data-lat-hep=".975 0" /><i className="neo" style={{ top: "98%" }} data-lat=".93 0" data-lat-hep=".975 0" /><div className="khung py-20 lg:py-32"><div className="grid gap-6 lg:grid-cols-2 lg:items-end"><ChuHien className="tieu-de">Đúng giờ là khóa, chia cho từng hợp tác xã</ChuHien><p className="max-w-md text-xl lg:pb-2">Ai nhận ít hơn thì được chia trước. Hợp tác xã nhỏ không bị lấn hết phần.</p></div>
      <div ref={box} className="san-chia" ><ul className="cho-chia" aria-label="Giỏ đang chờ">{NHA.map((n, i) => (i + 1 >= buoc ? the(n, i) : null))}{buoc > NHA.length && <li className="self-center text-lg">Tám giỏ đã có nơi lo.</li>}</ul>
        <div className="hai-htx">{ten.slice(0, 2).map((t, k) => { const ds = NHA.map((n, i) => [n, i] as const).filter(([n, i]) => i + 1 < buoc && cua(n)?.cooperativeId === String(k)), kg = ds.reduce((s, [n, i]) => s + kgGio(n, i), 0), mo = k ? 9 : 14; return <div key={t} data-minh={(buoc > NHA.length && minh?.cooperativeId === String(k)) || undefined}><p className="flex items-baseline justify-between gap-3"><b className="font-dau text-2xl font-extrabold">{t}</b><span>{soKg(kg)} trên {soKg(mo)}</span></p><span className="thanh-nhan"><i style={{ width: `${(kg / mo) * 100}%` }} /></span><ul>{ds.map(([n, i]) => the(n, i))}</ul></div>; })}</div></div>
      <div className="mt-8 flex min-h-16 flex-wrap items-center gap-x-6 gap-y-3" aria-live="polite">{buoc > NHA.length && minh && <><p className="max-w-2xl text-xl"><b>Giỏ của bạn về {ten[Number(minh.cooperativeId)]}.</b> {minh.reason}</p><button type="button" className="nut nut-vien" onClick={() => setBuoc(1)}><RotateCcw className="size-4.5" aria-hidden="true" />Chia lại</button></>}</div></div></section>
  );
}

const CHANG = [["Lấy ở sân kho", "Người giao quét tem, giỏ nào ra giỏ nấy."], ["Đang trên đường", "Bạn mở đơn là thấy xe đang ở đâu, mấy nhà nữa tới bạn."], ["Tới cổng nhà", "Quét mã trên tem: ai trồng, gieo hôm nào, phun gì, hết cách ly ngày nào."]] as const;
/** Giao hàng: cuộn là xe chạy. */
function GiaoToi() {
  const [ref, p] = useDoan(), { p: phan } = useContext(Bo), at = Math.min(2, Math.floor(p * 3));
  return (
    <section ref={ref} className="doan-giao"><i className="neo" style={{ top: "10%" }} data-lat=".93 0" data-lat-hep=".975 0" /><i className="neo" style={{ top: "92%" }} data-lat=".93 0" data-lat-hep=".975 0" /><div className="doan-dinh"><span className="giao-anh"><Photo id="cho" decorative className="!absolute inset-0 size-full" sizes="100vw" /></span>
      <div className="khung giao-chu"><div className="giao-loi">{CHANG.map(([t, d], i) => <div key={t} data-dang={i === at || undefined} aria-hidden={i !== at}><h2>{t}</h2><p>{d}</p></div>)}</div>
        <div className="duong-xe" aria-hidden="true"><i style={{ width: `${p * 100}%` }} /><span className="xe" style={{ left: `${p * 100}%` }}><BoRau className="size-14" lat="#a3174f" /></span>{["Sân kho", "Cầu Rồng", "Nhà bạn"].map((t, i) => <b key={t} style={{ left: `${i * 50}%` }} data-qua={p >= i * 0.5 - 0.02 || undefined}>{t}</b>)}</div><p className="giao-phan">{soKg(phan.kg)} {phan.rau.name.toLowerCase()}, {tien(phan.kg * phan.rau.price)}</p></div></div></section>
  );
}
function BuaCom() {
  const { p } = useContext(Bo), mon = [...p.rau.mon].sort((a, b) => Number(b.coAnh) - Number(a.coAnh)), m = mon[0];
  return (
    <section className="bua-com"><div className="khung grid gap-10 py-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-20 lg:py-32"><div className="mam-com hien-anh" data-lat=".62 .0 34" data-lat-hep=".6 0 22"><Photo id={m?.id ?? p.rau.id} fallback={p.rau.id} className="size-full" sizes="(min-width: 1024px) 640px, 100vw" /></div>
      <div><ChuHien className="tieu-de">Mở lạt, bắc chảo thôi</ChuHien><p className="mt-5 max-w-md text-xl">Bó {p.rau.name.toLowerCase()} {soKg(p.kg)} của bạn nấu được mấy món ni:</p><ul className="mt-5 grid">{mon.slice(0, 4).map((x) => <li key={x.id}><Link href={`/mon/${x.id}`} className="mon-chu">{x.name}</Link></li>)}</ul><div className="mt-8 flex flex-wrap gap-3"><Link href={`/rau/${p.rau.id}`} className="nut px-7">Đặt {p.rau.name.toLowerCase()} thật</Link><Link href="/mon" className="nut nut-vien">Xem mọi món</Link></div></div></div></section>
  );
}
const VAI = [["Gia đình", "Đặt trong vài phút, biết rau từ đâu tới.", "cho", "#ffd326", "#1f1b1d", "/rau"], ["Nông hộ", "Bấm hoặc nói một câu là xong sổ.", "nong-ho", "#14592f", "#fff", "/dang-nhap"], ["Hợp tác xã", "Có phiếu hái sẵn, có căn cứ tính vụ sau.", "phieu", "#7a1640", "#fff", "/hop-tac-xa"], ["Điều phối", "Trông cả chợ trên một màn hình.", "dieu-phoi", "#3b2560", "#fff", "/dang-nhap"]] as const;
function BonVai() {
  return <section><div className="khung pt-20 pb-10 lg:pt-32"><ChuHien className="tieu-de max-w-3xl">Bốn người, một bó rau</ChuHien></div><ul className="bon-vai">{VAI.map(([t, d, man, mau, chu, href]) => <li key={t} style={{ background: mau, color: chu }}><Link href={href}><span className="vai-chu"><b>{t}</b><span>{d}</span></span><DienThoai id={man} decorative className="vai-may" /></Link></li>)}</ul></section>;
}
export function TheoBoRau({ rau, htx, children }: { rau: RauThu[]; htx: string[]; children: ReactNode }) {
  const goc = useRef<HTMLDivElement>(null), [p, setP] = useState<Phan>({ rau: rau[0], kg: 1.5, giu: false });
  return (
    <Bo value={{ p, dat: (x) => setP({ ...p, ...x }) }}><div ref={goc} className="theo-bo"><SoiLat goc={goc} />
      <section className="mo-dau" data-toi="sang"><div className="khung mo-trong"><div className="z-1"><h1>Đi theo một bó rau&nbsp;ni</h1><p className="mt-6 max-w-md text-xl lg:text-2xl">Từ lúc còn trên luống tới mâm cơm nhà bạn. Cuộn xuống, sợi lạt dẫn đường.</p></div><div className="mo-bo" data-lat=".72 .66" data-lat-hep=".72 .66"><BoRau className="size-full" /></div></div></section>
      <RauLon /><GiuPhan rau={rau} /><ChiaDon htx={htx} />
      <section className="hai-dung"><i className="neo" style={{ top: "50%" }} data-lat=".93 0" data-lat-hep=".975 0" /><div className="hien-anh absolute inset-0"><Photo id="hai" decorative className="!absolute inset-0 size-full" sizes="100vw" /><span className="absolute inset-0 bg-linear-to-t from-[#2a0a17] via-[#2a0a17]/40 to-transparent" /></div><div className="khung relative pt-[34svh] pb-16 lg:pb-24"><ChuHien className="tieu-de max-w-4xl">{`Hái đúng ${soKg(DON.reduce((a, b) => a + b, 0) + p.kg)}, không dư một cọng`}</ChuHien><p className="mt-5 max-w-xl text-xl text-white/90">Trong đó có {soKg(p.kg)} {p.rau.name.toLowerCase()} của bạn. Phần chưa ai đặt vẫn đứng trên luống, chờ đợt sau.</p></div></section>
      <GiaoToi /><BuaCom /></div><BonVai />{children}</Bo>
  );
}
