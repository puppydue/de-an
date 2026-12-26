"use client";
/** Khung chứa mảnh vườn 3D. Ảnh tĩnh hiện trước; máy không vẽ được 3D thì dùng luôn ảnh tĩnh của từng cảnh. */
import Link from "next/link";
import { useEffect, useRef, type RefObject } from "react";
import { canhTai, KICH_BAN, type Luong } from "@/domain/vuon";
import type { Vuon } from "./canh";

export interface BienLuong { i: number; id: string; name: string; note: string; /** Bấm vào biển thì đi đâu. Bỏ trống: trang của loại rau đó. */ href?: string; do?: boolean }
interface P { luong: Luong[]; /** Vị trí trong kịch bản, 0 tới 5. Cha đổi số này khi cuộn. */ tai: RefObject<number>; bien?: BienLuong[]; /** Biển tên luống hiện suốt, không chỉ ở cảnh mở đầu. */ bienLuon?: boolean; /** Biển đứng trên ngọn rau, khi đầu luống bị khối khác che. */ bienCao?: boolean; /** Vẽ một lần rồi thôi, cho trang làm việc trên điện thoại đỡ tốn pin. */ tinh?: boolean; dau?: number; className?: string }
export function SanKhau({ luong, tai, bien = [], bienLuon, bienCao, tinh, dau = 0, className = "" }: P) {
  const box = useRef<HTMLDivElement>(null), hinh = useRef<HTMLCanvasElement>(null), nen = useRef<HTMLImageElement>(null), nhan = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = box.current!, cv = hinh.current!, yen = matchMedia("(prefers-reduced-motion: reduce)").matches, chuot: [number, number] = [0, 0], dich: [number, number] = [0, 0];
    let vuon: Vuon | null = null, xLuong: (i: number, n: number) => number = () => 0, het = false, thay = false, raf = 0, t = tai.current ?? dau, cu = 0, dem = 0, tong = 0, bo = !!tinh && !matchMedia("(min-width: 1024px) and (hover: hover)").matches, veRoi = -1, hong = false;
    const do_ = () => { const r = el.getBoundingClientRect(); vuon?.khung(Math.max(1, Math.round(r.width)), Math.max(1, Math.round(r.height))); veRoi = -1; };
    const dat = () => { const ul = nhan.current; if (!ul || !vuon) return; const w = el.clientWidth, h = el.clientHeight, mo = bienLuon ? 1 : Math.max(0, 1 - Math.max(0, t) * 4); ul.style.opacity = String(mo); ul.toggleAttribute("inert", mo < 0.5); const goc = el.getBoundingClientRect(), tranh = [...(el.closest("[data-toi]")?.querySelectorAll("[data-tranh]") ?? [])].flatMap((x) => (x.getAttribute("data-tranh") === "con" ? [...x.children] : [x])).map((x) => x.getBoundingClientRect());
      [...ul.children].forEach((li, k) => { const e = li as HTMLElement, [x, y0] = vuon!.chieu(xLuong(bien[k].i, luong.length), bienCao ? 0.62 : 0.3, vuon!.dauLuong + (bienCao ? -0.5 : 0.13)), nua = e.offsetWidth / 2, cao = e.offsetHeight, y = bienCao ? y0 - cao : y0, ra = x < nua + 8 || x > w - nua - 8 || y > h - cao * 0.4 || tranh.some((r) => r.left - goc.left < x + nua + 12 && r.right - goc.left > x - nua - 12 && r.top - goc.top < y + cao + 10 && r.bottom - goc.top > y - 10); e.style.visibility = ra ? "hidden" : "visible"; e.style.transform = `translate(${x}px, ${y}px) translate(-50%, 0)`; }); };
    const khung = (bay: number) => {
      raf = 0; if (het || !thay) return;
      const dt = Math.min(0.1, (bay - cu) / 1000 || 0.016), muc = yen ? Math.round(tai.current ?? 0) : tai.current ?? 0; cu = bay; t += (muc - t) * (yen ? 1 : 1 - Math.exp(-dt * 10)); if (Math.abs(muc - t) < 0.0005) t = muc;
      chuot[0] += (dich[0] - chuot[0]) * 0.05; chuot[1] += (dich[1] - chuot[1]) * 0.05;
      if (hong) { const k = Math.round(t); if (k !== veRoi) { veRoi = k; nen.current!.src = `/vuon/canh-${k}.webp`; } }
      else if (vuon && (!(yen || bo) || t !== veRoi)) {
        vuon.ve(canhTai(t), yen || bo ? 2 : bay / 1000, chuot); dat(); veRoi = t; cv.dataset.xong = "1";
        // máy chậm: hạ độ nét, chậm nữa thì chỉ vẽ khi cuộn
        if (dt < 0.1) { tong += dt; dem++; if (dem === 40) { const tb = tong / dem; if (tb > 0.03) { if (vuon.haNet()) do_(); else if (tb > 0.045) bo = true; } dem = tong = 0; } }
      }
      raf = requestAnimationFrame(khung);
    };
    const chay = () => { if (!raf && thay) { cu = performance.now(); raf = requestAnimationFrame(khung); } };
    import("./canh").then(async (m) => { if (het) return; xLuong = m.xLuong; const v = await m.moVuon(cv, { luong, nhe: innerWidth < 760 || (navigator.hardwareConcurrency ?? 8) <= 4, gio: !yen }); if (het) return v.dong(); vuon = v; do_(); chay(); }).catch(() => { hong = true; el.dataset.tinh = "1"; chay(); });
    const o = new IntersectionObserver(([e]) => { thay = e.isIntersecting; chay(); }), s = new ResizeObserver(do_), re = (e: PointerEvent) => { if (e.pointerType === "mouse" && !yen) { dich[0] = (e.clientX / innerWidth) * 2 - 1; dich[1] = (e.clientY / innerHeight) * 2 - 1; } }, mat = (e: Event) => { e.preventDefault(); hong = true; veRoi = -1; delete cv.dataset.xong; };
    o.observe(el); s.observe(el); addEventListener("pointermove", re, { passive: true }); cv.addEventListener("webglcontextlost", mat);
    return () => { het = true; cancelAnimationFrame(raf); o.disconnect(); s.disconnect(); removeEventListener("pointermove", re); cv.removeEventListener("webglcontextlost", mat); vuon?.dong(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- vườn chỉ dựng một lần cho mỗi trang
  }, []);
  return (
    <div ref={box} className={`san-khau ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nền đổi theo cảnh, không cần bộ tối ưu */}
      <img ref={nen} src={`/vuon/canh-${dau}.webp`} alt="" fetchPriority="high" /><canvas ref={hinh} aria-hidden="true" />
      {bien.length > 0 && <ul ref={nhan} className="bien-luong" aria-label="Rau đang bán">{bien.map((b) => <li key={b.id}><Link href={b.href ?? `/rau/${b.id}`} data-do={b.do || undefined}><b>{b.name}</b><span>{b.note}</span></Link></li>)}</ul>}
    </div>
  );
}
