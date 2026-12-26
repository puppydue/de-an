"use client";
/** Cuộn theo cảnh: lăn một nhịp, bấm phím mũi tên hay vuốt một cái là sang hẳn cảnh kế. Ra khỏi phần này thì trang cuộn như thường. */
import { useEffect, type RefObject } from "react";
import { DI, lan, mocKe, NHIP_DAU } from "@/domain/cuon";

const em = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
export function useCuonCanh(goc: RefObject<HTMLElement | null>, dau = 64) {
  useEffect(() => {
    const el = goc.current!, yen = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let nhip = NHIP_DAU, raf = 0;
    const moc = () => { const y = scrollY, ds = [...el.querySelectorAll<HTMLElement>("[data-chang]")].map((c) => Math.round(c.getBoundingClientRect().top + y)); ds[0] = 0; return [...ds, Math.round(el.getBoundingClientRect().bottom + y - dau)]; };
    const dung = () => { cancelAnimationFrame(raf); raf = 0; };
    const toi = (dich: number) => { dung(); if (yen) return scrollTo({ top: dich, behavior: "instant" }); const tu = scrollY, t0 = performance.now(), chay = (t: number) => { const k = Math.min(1, (t - t0) / DI); scrollTo({ top: tu + (dich - tu) * em(k), behavior: "instant" }); raf = k < 1 ? requestAnimationFrame(chay) : 0; }; raf = requestAnimationFrame(chay); };
    /** Đang ở trong phần cuộn theo cảnh và còn cảnh để đi về phía đó. */
    const ke = (chieu: -1 | 1) => { const m = moc(), cuoi = m.at(-1)!; return scrollY > cuoi + 2 || (chieu > 0 && scrollY >= cuoi - 2) ? null : mocKe(m, scrollY, chieu); };
    const lanChuot = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || (e.target as Element).closest?.("dialog")) return;
      const dich = ke(e.deltaY > 0 ? 1 : -1); if (dich === null && !raf) return;
      e.preventDefault(); const [n, di] = lan(nhip, e.deltaY * (e.deltaMode === 1 ? 33 : 1), performance.now()); nhip = n;
      // dừng lưng chừng giữa hai cảnh thì đi tiếp luôn, không chờ nhịp mới
      const lech = !raf && !moc().some((m) => Math.abs(m - scrollY) <= 4);
      if (dich !== null && (di || (lech && Math.abs(e.deltaY) >= 2))) { if (!di) nhip = { ...n, khoa: performance.now() + DI + 60 }; toi(dich); }
    };
    const phim = (e: KeyboardEvent) => { if (e.altKey || e.ctrlKey || e.metaKey || (e.target as Element).closest?.("input, textarea, select, dialog, [role=menu]")) return; const o = (e.target as Element).closest?.("a, button, summary"), chieu = e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey && !o) ? 1 : e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey && !o) ? -1 : 0; if (!chieu) return; const dich = ke(chieu); if (dich === null && !raf) return; e.preventDefault(); if (dich !== null && !raf) toi(dich); };
    const bam = (e: MouseEvent) => { const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey) return; const d = document.getElementById(a.hash.slice(1)); if (!d) return; const i = [...el.querySelectorAll("[data-chang]")].indexOf(d); e.preventDefault(); toi(i >= 0 ? moc()[i] : moc().at(-1)!); };
    // Màn hình chạm: trang đi theo ngón tay, thả ra thì sang hẳn cảnh kế. Chụm hai ngón để phóng to thì không can thiệp.
    let vuot: { y: number; tu: number; di: boolean } | null = null;
    const dat = (e: TouchEvent) => { vuot = e.touches.length === 1 && !(e.target as Element).closest?.("dialog") && scrollY < moc().at(-1)! + 2 ? { y: e.touches[0].clientY, tu: scrollY, di: false } : null; if (vuot) dung(); };
    const keo = (e: TouchEvent) => { if (!vuot || e.touches.length > 1) return void (vuot = null); const d = vuot.y - e.touches[0].clientY; if (!vuot.di) { if (Math.abs(d) < 6) return; if (ke(d > 0 ? 1 : -1) === null) return void (vuot = null); vuot.di = true; } if (e.cancelable) e.preventDefault(); scrollTo({ top: vuot.tu + d, behavior: "instant" }); };
    const tha = (e: TouchEvent) => { if (!vuot?.di) return void (vuot = null); const d = vuot.y - e.changedTouches[0].clientY, m = moc(), dich = Math.abs(d) < 40 ? m.reduce((a, b) => (Math.abs(b - vuot!.tu) < Math.abs(a - vuot!.tu) ? b : a)) : mocKe(m, vuot.tu, d > 0 ? 1 : -1); vuot = null; if (dich !== null) toi(dich); };
    addEventListener("touchstart", dat, { passive: true }); addEventListener("touchmove", keo, { passive: false }); addEventListener("touchend", tha, { passive: true }); addEventListener("touchcancel", tha, { passive: true });
    addEventListener("wheel", lanChuot, { passive: false }); addEventListener("keydown", phim); el.addEventListener("click", bam);
    return () => { dung(); removeEventListener("wheel", lanChuot); removeEventListener("keydown", phim); removeEventListener("touchstart", dat); removeEventListener("touchmove", keo); removeEventListener("touchend", tha); removeEventListener("touchcancel", tha); el.removeEventListener("click", bam); };
  }, [goc, dau]);
}
