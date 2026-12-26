"use client";
/** Trang Nấu gì, như tấm bảng thực đơn quán cơm: chọn rau trong tủ, ra mấy món nấu được với rau đó. Mỗi lúc chỉ thấy món của một loại rau. */
import { Clock, Search, Shuffle, X } from "lucide-react";
import Link from "next/link";
import { useState, ViewTransition } from "react";
import { hoaDau } from "@/domain/dates";
import { Photo } from "./photo";
export interface MonAn { id: string; name: string; intro: string; photo: string | null; coAnh: boolean; crop: string; cropName: string; minutes: number; steps: number; tags: string[]; grams: number }
export interface RauMon { id: string; name: string; photo: string | null; con: string | null }
const khongDau = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();
const KIEU = ["canh", "xào", "luộc", "gỏi", "lẩu"], NEN: Record<string, [string, string]> = { "cai-ngot": ["#ffd326", "#1f1b1d"], "mong-toi": ["#14592f", "#fff"], "rau-den": ["#7a1640", "#fff"], "rau-muong": ["#dcebc9", "#1f1b1d"] };
const kieuCua = (d: MonAn) => KIEU.find((k) => d.tags.includes(k)) ?? "khác";

export function ThucDonRau({ list, rau, dau }: { list: MonAn[]; rau: RauMon[]; dau?: string }) {
  const [loai, setLoai] = useState(dau ?? rau[0]?.id), [phut, setPhut] = useState(0), [q, setQ] = useState(""), [tro, setTro] = useState<string | null>(null), key = khongDau(q.trim());
  const ra = list.filter((d) => (key ? [d.name, d.cropName, ...d.tags].some((t) => khongDau(t).includes(key)) : d.crop === loai) && (!phut || d.minutes <= phut)), nhom = [...KIEU, "khác"].map((k) => [k, ra.filter((d) => kieuCua(d) === k)] as const).filter(([, x]) => x.length), noi = ra.find((d) => d.id === tro) ?? ra.find((d) => d.coAnh || d.photo) ?? ra[0], [nen, chu] = NEN[loai] ?? ["#14592f", "#fff"];
  const boc = () => { const x = ra.filter((d) => d.id !== noi?.id); if (x.length) setTro(x[Math.floor(Math.random() * x.length)].id); };
  return (
    <div className="bang-mon" style={{ background: nen, color: chu }}>
      <div role="group" aria-label="Rau trong tủ" className="tu-rau">{rau.map((r) => <button key={r.id} type="button" aria-pressed={!key && loai === r.id} onClick={() => { setLoai(r.id); setQ(""); setTro(null); }}><Photo id={r.id} photo={r.photo} decorative className="!absolute inset-0 size-full" sizes="(min-width: 1024px) 25vw, 50vw" /><span><b>{r.name}</b><small>{r.con ?? "Chưa mở bán"}</small></span></button>)}</div>
      <div className="khung grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-16 lg:py-16">
        <div><div className="flex flex-wrap items-center gap-2.5">{([[0, "Bao lâu cũng được"], [15, "15 phút"], [30, "30 phút"]] as const).map(([n, t]) => <button key={n} type="button" className="loc-mon" aria-pressed={phut === n} onClick={() => setPhut(n)}>{t}</button>)}<label className="tim-mon"><span className="sr-only">Tìm món</span><Search aria-hidden="true" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm trong mọi món" />{q && <button type="button" aria-label="Xóa chữ tìm" onClick={() => setQ("")}><X className="size-5" /></button>}</label></div>
          <p className="sr-only" role="status">{ra.length} món</p>
          <div key={`${loai}${phut}${key}`} className="bang-chu">{nhom.map(([k, ds]) => <section key={k}><h2>{hoaDau(k === "khác" ? "Món khác" : k)}</h2><ul>{ds.map((d) => <li key={d.id}><Link href={`/mon/${d.id}`} data-tro={noi?.id === d.id || undefined} onPointerEnter={(e) => { if (e.pointerType === "mouse") setTro(d.id); }} onFocus={() => setTro(d.id)}><span>{d.name}</span><i aria-hidden="true" /><small>{d.minutes} phút</small></Link></li>)}</ul></section>)}</div>
          {!ra.length && <p className="mt-8 text-xl">Không có món nào khớp. {phut ? "Thử cho thêm thời gian." : "Thử chữ khác."}</p>}</div>
        {noi && <aside className="mon-noi"><div className="mon-noi-trong"><Link href={`/mon/${noi.id}`}><ViewTransition name={`mon-${noi.id}`} share="anh-di"><span className="mon-anh" key={noi.id}><Photo id={noi.id} photo={noi.photo} fallback={noi.crop} decorative priority className="size-full" sizes="440px" />{!noi.coAnh && !noi.photo && <em>Ảnh {noi.cropName.toLowerCase()}, món chưa có ảnh</em>}</span></ViewTransition><b>{noi.name}</b><span className="mt-2 block opacity-90">{noi.intro}</span><span className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-semibold"><span className="flex items-center gap-2"><Clock className="size-4.5" aria-hidden="true" />{noi.minutes} phút</span><span>{noi.steps} bước</span><span>{noi.grams} g rau mỗi người</span></span></Link><button type="button" className="loc-mon mt-5" onClick={boc}><Shuffle className="size-4.5" aria-hidden="true" />Chọn giúp tôi</button></div></aside>}
      </div></div>
  );
}
