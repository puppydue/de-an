"use client";
/** Bản đồ nhỏ: ảnh nền của OpenStreetMap, ghim điểm gom, xe và nhà. Tự vẽ, không cần thư viện bản đồ. */
import { Home, Store } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { khungBanDo, type Diem } from "@/domain/giao-hang";
import { BoRau } from "./logo";
export function BanDo({ hub, home, xe, cao = 320 }: { hub: Diem | null; home: Diem | null; xe: Diem | null; cao?: number }) {
  const ref = useRef<HTMLDivElement>(null), [w, setW] = useState(0), ds = [["hub", hub], ["home", home], ["xe", xe]].filter((x): x is [string, Diem] => !!x[1]);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width))); o.observe(ref.current!); return () => o.disconnect(); }, []);
  if (!ds.length) return null;
  const k = w ? khungBanDo(ds.map((d) => d[1]), w, cao) : null, at = (t: string) => k && ds.some((d) => d[0] === t) ? k.ghim[ds.findIndex((d) => d[0] === t)] : null, a = at("hub"), h = at("home"), x = at("xe");
  return (
    <div ref={ref} className="ban-do" style={{ height: cao }}><div role="img" aria-label={xe ? "Bản đồ: xe đang trên đường tới nhà bạn" : "Bản đồ điểm gom và nhà bạn"}>
      {/* Máy chủ ảnh của OpenStreetMap đòi biết trang nào đang dùng, nên cho gửi tên miền. */}
      {k?.o.map((o) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={`${k.z}/${o.x}/${o.y}`} src={`https://tile.openstreetmap.org/${k.z}/${o.x}/${o.y}.png`} alt="" width={256} height={256} referrerPolicy="strict-origin-when-cross-origin" style={{ left: o.left, top: o.top }} />)}
      {k && <svg width={w} height={cao} aria-hidden="true">{a && h && <path d={`M${a.x} ${a.y}Q${(a.x + h.x) / 2 + (h.y - a.y) * 0.18} ${(a.y + h.y) / 2 - (h.x - a.x) * 0.18} ${h.x} ${h.y}`} fill="none" stroke="#a3174f" strokeWidth="4" strokeDasharray="2 9" strokeLinecap="round" />}</svg>}
      {a && <span className="ghim" style={{ left: a.x, top: a.y }}><Store /></span>}{h && <span className="ghim ghim-nha" style={{ left: h.x, top: h.y }}><Home /></span>}{x && <span className="ghim-xe" style={{ left: x.x, top: x.y }}><BoRau className="size-9" /></span>}</div>
      <a className="ban-do-nguon" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></div>
  );
}
