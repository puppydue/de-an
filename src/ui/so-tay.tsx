"use client";
/** Sổ tay nhìn bằng hình: dòng thời gian các việc, đời một lứa rau, các lần dự báo, lịch sử thay đổi. */
import { ArrowRight, Camera, Cog, Droplets, Leaf, Mic, ShoppingBasket, SprayCan, Sprout, type LucideIcon } from "lucide-react";
import { useState } from "react";
import type { LogKind } from "@/data/types";
import { addDays, diffDays, ngay, soKg, thuNgay } from "@/domain/dates";
import { cachNay, doiLua, lechDuBao, nhomNgay, trucDuBao } from "@/domain/so-tay";

const HINH: Record<LogKind | "sow", LucideIcon> = { water: Droplets, fertilize: Leaf, spray: SprayCan, harvest: ShoppingBasket, note: Camera, sow: Sprout };
const TEN: Record<LogKind, string> = { water: "Tưới", fertilize: "Bón", spray: "Phun thuốc", harvest: "Thu hoạch", note: "Ghi chú" };
export const DauViec = ({ kind }: { kind: LogKind | "sow" }) => { const I = HINH[kind]; return <span className={`dau-viec viec-${kind}`} aria-hidden="true"><I /></span>; };

export interface DongSo { id: string; kind: LogKind; ten: string; on: string; oDau?: string; kg: number | null; thuoc: string | null; cachLy: number | null; note: string | null; anh: string | null; noi: boolean }
export function SoTay({ rows, today }: { rows: DongSo[]; today: string }) {
  const [loc, setLoc] = useState<LogKind | null>(null), [n, setN] = useState(12), loai = (Object.keys(TEN) as LogKind[]).filter((k) => rows.some((r) => r.kind === k)), xem = rows.filter((r) => !loc || r.kind === loc), ngays = nhomNgay(xem, (r) => r.on);
  return (
    <div>{loai.length > 1 && rows.length > 4 && <div role="group" aria-label="Lọc theo việc" className="mb-5 flex flex-wrap gap-2"><button type="button" className="kieu" aria-pressed={!loc} onClick={() => setLoc(null)}>Tất cả {rows.length}</button>{loai.map((k) => { const I = HINH[k]; return <button key={k} type="button" className="kieu flex items-center gap-2" aria-pressed={loc === k} onClick={() => setLoc(k)}><I className="size-4.5" aria-hidden="true" />{TEN[k]} {rows.filter((r) => r.kind === k).length}</button>; })}</div>}
      <ol className="so-tay">{ngays.slice(0, n).map(([d, ds]) => <li key={d}><p className="so-ngay"><b>{ngay(d)}</b><span className="phu text-sm">{cachNay(d, today)}</span></p><ul className="so-viec">{ds.map((l) => { const het = l.cachLy ? addDays(l.on, l.cachLy) : null; return (
        <li key={l.id}><DauViec kind={l.kind} /><div className="so-the" data-loai={l.kind}><div className="flex flex-wrap items-baseline justify-between gap-x-4"><p className="text-lg leading-snug font-semibold">{l.ten}</p>{l.kg ? <p className="so-to">{soKg(l.kg)}</p> : null}</div>{l.oDau && <p className="phu">{l.oDau}</p>}
          {l.kind === "spray" && het && <div className="mt-2 flex flex-wrap items-center gap-2"><span className="chip chip-xam">{l.thuoc}</span><span className={`chip ${het > today ? "chip-ot" : ""}`}>{het > today ? `Cách ly tới ${ngay(het)}, ${cachNay(het, today).toLowerCase()}` : `Hết cách ly từ ${ngay(het)}`}</span></div>}
          {l.note && <p className="mt-1">{l.note}</p>}{l.noi && <p className="phu mt-1 flex items-center gap-1.5 text-sm"><Mic className="size-4" aria-hidden="true" />Ghi bằng giọng nói</p>}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {l.anh && <img src={l.anh} loading="lazy" alt="Ảnh chụp lứa rau" className="mt-2.5 max-h-64 rounded-xl" />}</div></li>); })}</ul></li>)}</ol>
      {ngays.length > n && <button type="button" className="nut nut-vien mt-5 w-full" onClick={() => setN(n + 20)}>Xem những ngày trước đó</button>}</div>
  );
}

/** Cả đời lứa rau trên một dải: gieo, tưới, bón, phun kèm khoảng cách ly, rồi tới khoảng hái. */
export function DoiLuaRau({ lua, logs, today }: { lua: { sownOn: string; from: string; to: string }; logs: { kind: LogKind; on: string; quarantine: number | null }[]; today: string }) {
  const d = doiLua<LogKind | "sow">(lua, [{ kind: "sow", on: lua.sownOn }, ...logs], today); let cu = -99, thap = false;
  return (
    <div><div className="doi-lua" tabIndex={0} role="img" aria-label={`Gieo ${ngay(lua.sownOn)}, ${logs.map((l) => `${TEN[l.kind].toLowerCase()} ${ngay(l.on)}`).join(", ")}, hái từ ${ngay(lua.from)} đến ${ngay(lua.to)}`}><div className="doi-trong">
      <span className="doi-luong" /><span className="doi-qua" style={{ width: `calc(${d.nay}% + 14px)` }} />{d.cachLy.map(([a, b], i) => <span key={i} className="doi-cach cach-ly" style={{ left: `${a}%`, width: `${b - a}%` }} />)}<span className="doi-hai" style={{ left: `${d.hai[0]}%`, width: `calc(${d.hai[1] - d.hai[0]}% + 14px)` }} />
      {d.viec.map((v) => { thap = v.x - cu < 7 ? !thap : false; cu = v.x; return <span key={v.on} className="doi-viec" data-thap={thap || undefined} style={{ left: `${v.x}%` }}><span>{v.kinds.map((k) => <DauViec key={k} kind={k} />)}</span></span>; })}
      {d.moc.filter((m) => Math.abs(m.x - d.nay) > 6).map((m) => <span key={m.on} className="doi-moc" style={{ left: `${m.x}%` }}>{ngay(m.on)}</span>)}<span className="doi-nay" style={{ left: `${d.nay}%` }}><span>Hôm nay</span></span></div></div>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-mo">{(["sow", ...(Object.keys(TEN) as LogKind[]).filter((k) => logs.some((l) => l.kind === k))] as (LogKind | "sow")[]).map((k) => <li key={k} className="flex items-center gap-2"><DauViec kind={k} />{k === "sow" ? "Gieo" : TEN[k]}</li>)}{d.cachLy.length > 0 && <li className="flex items-center gap-2"><i className="cach-ly h-4 w-6 rounded" />Đang cách ly</li>}<li className="flex items-center gap-2"><i className="h-4 w-6 rounded bg-ma" />Khoảng hái</li></ul></div>
  );
}

export interface LanBao { id: string; made_on: string; method: string; ten: string; harvest_from: string; harvest_to: string; is_chosen: boolean }
/** Mỗi lần tính là một thanh trên cùng trục ngày. Thanh xanh là lần đang dùng. */
export function CacLanBao({ ds, today }: { ds: LanBao[]; today: string }) {
  const [het, setHet] = useState(false), xep = [...ds].sort((a, b) => b.made_on.localeCompare(a.made_on) || Number(b.is_chosen) - Number(a.is_chosen)), t = trucDuBao(ds, today), l = lechDuBao(ds), dung = xep.find((d) => d.is_chosen);
  if (!ds.length) return <p className="phu">Chưa có lần dự báo nào.</p>;
  return (
    <div>{dung && <dl className="luoi-so mb-5"><div><dt>Đang dùng</dt><dd>{ngay(dung.harvest_from)} tới {ngay(dung.harvest_to)}</dd></div><div><dt>Cách tính</dt><dd>{dung.ten}</dd></div>{l && <div><dt>So với lúc đầu</dt><dd>{l.cau.replace(" so với lần tính đầu", "")}</dd></div>}</dl>}
      <ul>{(het ? xep : xep.slice(0, 4)).map((d) => { const a = t.x(d.harvest_from), b = t.x(addDays(d.harvest_to, 1)), dung1 = d === dung; return <li key={d.id} className="bao-hang" data-dung={dung1 || undefined}><p className="leading-snug"><b className="font-semibold">{d.ten}</b><span className="phu block text-sm">Tính ngày {ngay(d.made_on)}{dung1 ? ", đang dùng" : ""}</span></p><div className="bao-vach"><span className="bao-thanh thanh-moc" style={{ left: `${a}%`, minWidth: `${b - a}%` }}>{ngay(d.harvest_from)}–{ngay(d.harvest_to)}</span><i className="bao-nay" style={{ left: `${t.x(today)}%` }} aria-hidden="true" /></div></li>; })}</ul>
      <p className="phu mt-2 flex items-center gap-2 text-sm"><i className="h-4 w-0.5 bg-[#c77d0a]" />Vạch cam là hôm nay</p>{xep.length > 4 && <button type="button" className="lien-nho mt-1" onClick={() => setHet(!het)}>{het ? "Thu gọn" : `Xem đủ ${xep.length} lần tính`}</button>}</div>
  );
}

export interface DongSua { id: string; at: string; on: string; gio: string; ai: string; may: boolean; viec: string; vi: string; kg: [number, number] | null; ma: string }
/** Ai sửa gì, lúc nào, vì sao. Số kg đổi thì thấy ngay tăng hay giảm. */
export function LichSu({ rows, today }: { rows: DongSua[]; today: string }) {
  const [loc, setLoc] = useState<"tat" | "nguoi" | "may" | "kg">("tat"), [n, setN] = useState(40), hop = { tat: () => true, nguoi: (r: DongSua) => !r.may, may: (r: DongSua) => r.may, kg: (r: DongSua) => !!r.kg }, xem = rows.filter(hop[loc]);
  return (
    <div><div role="group" aria-label="Lọc" className="mb-5 flex flex-wrap gap-2">{([["tat", "Tất cả"], ["nguoi", "Người làm"], ["may", "Máy làm"], ["kg", "Có đổi số kg"]] as const).map(([k, t]) => <button key={k} type="button" className="kieu" aria-pressed={loc === k} onClick={() => { setLoc(k); setN(40); }}>{t} {rows.filter(hop[k]).length}</button>)}</div>
      {!xem.length && <p className="the-so">Không có dòng nào thuộc loại này.</p>}
      <ol className="so-tay">{nhomNgay(xem.slice(0, n), (r) => r.on).map(([d, ds]) => <li key={d}><p className="so-ngay"><b>{ngay(d)}</b><span className="phu text-sm">{cachNay(d, today)}</span></p><ul className="so-viec">{ds.map((r) => <li key={r.id}><span className={`dau-viec ${r.may ? "viec-water" : "viec-harvest"} font-dau font-extrabold`} aria-hidden="true">{r.may ? <Cog /> : r.ai.trim().split(/\s+/).at(-1)![0]}</span><div className="so-the"><div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1"><p className="text-lg leading-snug font-semibold">{r.viec}</p>{r.kg && <span className="doi-kg" data-chieu={r.kg[1] > r.kg[0] ? "tang" : r.kg[1] < r.kg[0] ? "giam" : undefined}>{soKg(r.kg[0])}<ArrowRight className="size-4" aria-label="thành" />{soKg(r.kg[1])}</span>}</div><p className="mt-0.5">{r.vi}</p><p className="phu mt-1 text-sm">{r.ai} lúc {r.gio}, mã {r.ma}</p></div></li>)}</ul></li>)}</ol>
      {xem.length > n && <button type="button" className="nut nut-vien mt-5 w-full" onClick={() => setN(n + 60)}>Xem thêm</button>}</div>
  );
}
/** Còn mấy ngày nữa thì hái, vẽ thành vòng tròn đầy dần. */
export function VongHai({ sownOn, from, to, quarantine, today }: { sownOn: string; from: string; to: string; quarantine: string | null; today: string }) {
  const khoa = quarantine && quarantine > today ? quarantine : null, moc = khoa && khoa > from ? khoa : from, con = diffDays(moc, today), p = sownOn > today ? 0 : Math.min(1, Math.max(0, diffDays(today, sownOn) / Math.max(1, diffDays(moc, sownOn)))), qua = to < today;
  return <div className="vong" data-mau={khoa || qua ? "ot" : con > 0 ? undefined : "xong"} role="img" aria-label={sownOn > today ? "Chưa gieo" : qua ? "Đã quá lứa" : con > 0 ? `Còn ${con} ngày nữa hái, ${thuNgay(moc)}` : "Hái được rồi"}><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43" /><circle cx="50" cy="50" r="43" pathLength="1" strokeDasharray={`${p} 1`} /></svg><span aria-hidden="true">{sownOn > today ? <b>Chờ gieo</b> : qua ? <b>Quá lứa</b> : con > 0 ? <><strong>{con}</strong>ngày nữa</> : <b>Hái được</b>}</span></div>;
}
