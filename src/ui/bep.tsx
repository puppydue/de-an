"use client";
/** Hướng dẫn nấu: chỉnh số người, đánh dấu nguyên liệu, và chế độ nấu từng bước có đồng hồ. */
import { ArrowLeft, ArrowRight, Check, Minus, Pause, Play, Plus, RotateCcw, Volume2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ACT_LABEL, amountFor, clock, isRawStep, type Recipe } from "@/domain/recipe";
import { Photo } from "./photo";

export function SoNguoi({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const b = "nhun grid size-11 place-items-center rounded-full disabled:opacity-35";
  return <div role="group" aria-label="Số người ăn" className="inline-flex items-center gap-1 rounded-full bg-white p-1 ring-1 ring-vien"><button type="button" aria-label="Bớt một người" className={`${b} bg-non`} disabled={value <= 1} onClick={() => onChange(value - 1)}><Minus className="size-5" aria-hidden="true" /></button><output className="min-w-22 text-center font-semibold tabular-nums">{value} người</output><button type="button" aria-label="Thêm một người" className={`${b} bg-la text-white`} disabled={value >= 12} onClick={() => onChange(value + 1)}><Plus className="size-5" aria-hidden="true" /></button></div>;
}
export interface GuideDish { id: string; photo: string | null; cropPhoto: string | null; name: string; crop: string; cropName: string; grams: number; selfPrep: string[] }
export function HuongDanNau({ dish, recipe, people }: { dish: GuideDish; recipe: Recipe; people: number }) {
  const [size, setSize] = useState(people), [done, setDone] = useState<string[]>([]), [from, setFrom] = useState<number | null>(null);
  const needs = [{ name: dish.cropName, amount: `${(dish.grams * size).toLocaleString("vi-VN")} g`, shop: true }, ...recipe.needs.map((x) => ({ name: x.name, amount: amountFor(x, size), shop: false })), ...(recipe.generic ? dish.selfPrep.map((name) => ({ name, amount: "Vừa ăn", shop: false })) : []), ...recipe.season.map((name) => ({ name, amount: "Vừa ăn", shop: false }))];
  return (
    <div className="grid gap-10 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-16">
      <section aria-labelledby="nl" className="lg:sticky lg:top-24 lg:self-start"><div className="flex flex-wrap items-center justify-between gap-3"><h2 id="nl">Cần có</h2><SoNguoi value={size} onChange={setSize} /></div>
        <ul className="mt-4">{needs.map((x) => <li key={x.name}><label className="nguyen-lieu flex min-h-13 cursor-pointer items-center gap-3 border-b border-vien py-2"><input type="checkbox" className="size-5 shrink-0 accent-la" checked={done.includes(x.name)} onChange={() => setDone(done.includes(x.name) ? done.filter((d) => d !== x.name) : [...done, x.name])} /><span className="ten flex-1 first-letter:uppercase">{x.name}{x.shop && <span className="chip ml-2">Có ở chợ</span>}</span><span key={x.amount} className="nay font-semibold tabular-nums">{x.amount}</span></label></li>)}</ul>
        <button type="button" className="nut mt-6 w-full" onClick={() => setFrom(0)}><Play className="size-5" aria-hidden="true" />Bắt đầu nấu</button><p className="phu mt-2 text-sm">Màn hình hiện từng bước chữ to, có đồng hồ bấm giờ.</p></section>
      <section aria-labelledby="cb"><h2 id="cb">{recipe.steps.length} bước nấu</h2>
        <ol className="mt-5 grid gap-4">{recipe.steps.map((s, i) => (
          <li key={i} className="hien"><button type="button" onClick={() => setFrom(i)} className="buoc-nau group grid w-full grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-3xl bg-white p-5 text-left ring-1 ring-vien"><span className="grid size-12 place-items-center self-start rounded-2xl bg-la font-dau text-2xl font-extrabold text-white" aria-hidden="true">{i + 1}</span>
            <span className="block"><span className="block text-xl font-bold"><span className="sr-only">Bước {i + 1}. </span>{s.title}</span><span className="mt-1 block text-mo">{s.text}</span><span className="mt-3 flex items-center gap-3 font-semibold text-la">{s.minutes ? <span className="chip chip-nghe">{s.minutes} phút</span> : null}<span className="mo-nau">Mở bước này</span></span></span></button></li>))}</ol>
        <p className="meo mt-6 rounded-3xl p-5"><b>Mẹo nhỏ.</b> {recipe.tip}</p></section>
      {from !== null && <CheDoNau dish={dish} recipe={recipe} start={from} onClose={() => setFrom(null)} />}
    </div>
  );
}
function beep() { try { const c = new AudioContext(); [0, 0.35, 0.7].forEach((t) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.2, c.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + t + 0.25); o.connect(g).connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + 0.26); }); } catch { /* máy không cho phát tiếng thì thôi */ } navigator.vibrate?.([200, 100, 200]); }
/** Mỗi bước một đồng hồ, tính theo giờ kết thúc: khóa màn hình hay lật sang bước khác thì vẫn chạy đúng. */
interface Hen { end: number | null; left: number }
function useDongHo(recipe: Recipe) {
  const full = (k: number) => (recipe.steps[k].minutes ?? 0) * 60, [all, setAll] = useState<Record<number, Hen>>({}), busy = Object.values(all).some((t) => t.end !== null);
  useEffect(() => { if (!busy) return; const t = setInterval(() => setAll((old) => Object.fromEntries(Object.entries(old).map(([k, x]) => { if (x.end === null) return [k, x]; const left = Math.max(0, Math.round((x.end - Date.now()) / 1000)); return [k, { end: left ? x.end : null, left }]; }))), 250); return () => clearInterval(t); }, [busy]);
  const over = Object.values(all).filter((t) => t.end === null && t.left === 0).length, before = useRef(0);
  useEffect(() => { if (over > before.current) beep(); before.current = over; }, [over]);
  const get = (k: number): Hen => all[k] ?? { end: null, left: full(k) }, set = (k: number, t: Hen) => setAll((o) => ({ ...o, [k]: t }));
  return { get, full, toggle: (k: number) => { const t = get(k); set(k, t.end !== null ? { end: null, left: t.left } : { end: Date.now() + (t.left || full(k)) * 1000, left: t.left || full(k) }); }, reset: (k: number) => set(k, { end: null, left: full(k) }), others: (i: number) => Object.entries(all).filter(([k, t]) => Number(k) !== i && (t.end !== null || t.left === 0)).map(([k, t]) => ({ k: Number(k), left: t.left })) };
}
function DongHo({ t, total, toggle, reset }: { t: Hen; total: number; toggle: () => void; reset: () => void }) {
  const r = 46, len = 2 * Math.PI * r, running = t.end !== null;
  return <div className="flex flex-wrap items-center gap-4"><div className="relative grid size-28 place-items-center"><svg viewBox="0 0 104 104" className="absolute inset-0 -rotate-90" aria-hidden="true"><circle cx="52" cy="52" r={r} fill="none" stroke="#ffffff26" strokeWidth="7" /><circle cx="52" cy="52" r={r} fill="none" stroke="#c4e04f" strokeWidth="7" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - t.left / total)} style={{ transition: "stroke-dashoffset .3s linear" }} /></svg><span role="timer" className="text-2xl font-bold tabular-nums">{clock(t.left)}</span></div>
    <div className="grid gap-1"><button type="button" className="nut nut-ma" onClick={toggle}>{running ? <Pause className="size-5" aria-hidden="true" /> : <Play className="size-5" aria-hidden="true" />}{running ? "Tạm dừng" : t.left === 0 ? "Bấm lại" : "Bấm giờ"}</button><button type="button" className="flex min-h-11 items-center gap-2 px-2 text-white/85 hover:text-white" onClick={reset}><RotateCcw className="size-4" aria-hidden="true" />Đặt lại</button></div><span role="status" className="font-semibold text-ma">{t.left === 0 ? "Hết giờ rồi" : ""}</span></div>;
}
function CheDoNau({ dish, recipe, start, onClose }: { dish: GuideDish; recipe: Recipe; start: number; onClose: () => void }) {
  const hen = useDongHo(recipe), box = useRef<HTMLDialogElement>(null), touch = useRef(0), [i, setI] = useState(start), [talk, setTalk] = useState(false), last = recipe.steps.length, end = i === last, s = recipe.steps[Math.min(i, last - 1)], go = (d: number) => { window.speechSynthesis?.cancel(); setI((x) => Math.min(last, Math.max(0, x + d))); };
  useEffect(() => { const d = box.current; if (d && !d.open) d.showModal(); document.documentElement.style.overflow = "hidden";
    // Có giọng tiếng Việt trong máy thì mới hiện nút đọc.
    const voices = () => setTalk(!!window.speechSynthesis?.getVoices().some((v) => v.lang.startsWith("vi"))); voices(); window.speechSynthesis?.addEventListener?.("voiceschanged", voices);
    let lock: { release: () => Promise<void> } | null = null, off = false; const keep = () => { if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").then((l) => { if (off) void l.release(); else lock = l; }).catch(() => {}); }; keep(); document.addEventListener("visibilitychange", keep);
    return () => { off = true; document.documentElement.style.overflow = ""; window.speechSynthesis?.cancel(); window.speechSynthesis?.removeEventListener?.("voiceschanged", voices); document.removeEventListener("visibilitychange", keep); void lock?.release(); }; }, []);
  const read = () => { const u = new SpeechSynthesisUtterance(`${s.title}. ${s.text}`); u.lang = "vi-VN"; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); };
  return (
    <dialog ref={box} onClose={onClose} aria-label={`Nấu ${dish.name}`} className="che-do-nau" onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }} onTouchStart={(e) => { touch.current = e.touches[0].clientX; }} onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 70) go(d < 0 ? 1 : -1); }}>
      <div className="flex h-dvh flex-col"><header className="flex items-center gap-4 px-5 pt-4 sm:px-10"><p className="flex-1 truncate font-semibold">{dish.name}</p><p className="tabular-nums text-white/80" aria-live="polite">{end ? "Xong" : `Bước ${i + 1} trên ${last}`}</p><button type="button" aria-label="Thoát chế độ nấu" className="nhun grid size-11 place-items-center rounded-full bg-white/12 hover:bg-white/20" onClick={() => box.current?.close()}><X className="size-5" aria-hidden="true" /></button></header>
        <div className="day-tien mx-5 mt-4 sm:mx-10" aria-hidden="true"><span style={{ width: `${(i / last) * 100}%` }} />{recipe.steps.map((_, k) => <i key={k} className={k < i ? "moc-roi" : ""} style={{ left: `${((k + 1) / last) * 100}%` }} />)}</div>
        {hen.others(i).length > 0 && <div className="mx-5 mt-4 flex flex-wrap gap-2 sm:mx-10">{hen.others(i).map((o) => <button key={o.k} type="button" className="nhun min-h-11 rounded-full bg-white/12 px-4 font-medium hover:bg-white/20" onClick={() => setI(o.k)}>{recipe.steps[o.k].title}: <span className="tabular-nums text-ma">{o.left ? clock(o.left) : "hết giờ"}</span></button>)}</div>}
        <div key={i} className="trang-buoc mx-auto grid w-full max-w-6xl flex-1 content-center items-center gap-6 overflow-y-auto px-5 py-4 sm:px-10 lg:grid-cols-2 lg:gap-16"><Photo id={!end && isRawStep(s) ? dish.crop : dish.id} photo={!end && isRawStep(s) ? dish.cropPhoto : dish.photo} fallback={dish.crop} decorative priority className="h-[28dvh] w-full rounded-[2rem] lg:h-[56dvh]" sizes="(min-width: 1024px) 560px, 100vw" />
          {end ? <div><h2 className="text-4xl lg:text-6xl">Mời cả nhà ăn cơm!</h2><p className="mt-4 text-xl text-white/85">{dish.name} đã xong. Nhớ tắt bếp.</p><button type="button" className="nut nut-ma mt-7" onClick={() => box.current?.close()}><Check className="size-5" aria-hidden="true" />Nấu xong rồi</button></div>
            : <div><p className="font-semibold text-ma">{ACT_LABEL[s.act]}</p><h2 className="mt-1 text-4xl lg:text-6xl">{s.title}</h2><p className="mt-4 max-w-prose text-xl leading-relaxed text-white/90 lg:text-2xl">{s.text}</p><div className="mt-6 flex flex-wrap items-center gap-6">{s.minutes ? <DongHo t={hen.get(i)} total={hen.full(i)} toggle={() => hen.toggle(i)} reset={() => hen.reset(i)} /> : null}{talk && <button type="button" className="flex min-h-11 items-center gap-2 text-white/85 hover:text-white" onClick={read}><Volume2 className="size-5" aria-hidden="true" />Đọc cho tôi nghe</button>}</div></div>}</div>
        <footer className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-3 px-5 pb-6 sm:px-10"><button type="button" className="nut nut-mo" disabled={i === 0} onClick={() => go(-1)}><ArrowLeft className="size-5" aria-hidden="true" />Lùi lại</button><button type="button" className="nut nut-ma" disabled={end} onClick={() => go(1)}>{i === last - 1 ? "Xong món" : "Bước sau"}<ArrowRight className="size-5" aria-hidden="true" /></button></footer></div>
    </dialog>
  );
}
