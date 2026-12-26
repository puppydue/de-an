"use client";
import { useEffect, useRef, type ReactNode } from "react";
/** Thanh đầu trang. `noi`: nằm trong suốt trên cảnh mở đầu, cuộn qua khỏi cảnh đó thì thành nền trắng. */
export function DauTrang({ noi, children }: { noi?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!noi) return;
    const cuon = () => { const s = document.querySelector("[data-toi]"), el = ref.current; if (el) { el.toggleAttribute("data-trong", !!s && s.getBoundingClientRect().bottom > 72); el.toggleAttribute("data-sang", s?.getAttribute("data-toi") === "sang"); } };
    cuon(); addEventListener("scroll", cuon, { passive: true }); return () => removeEventListener("scroll", cuon);
  }, [noi]);
  return <header ref={ref} data-noi={noi || undefined} data-trong={noi || undefined} className="dau-trang sticky top-0 z-30">{children}</header>;
}
