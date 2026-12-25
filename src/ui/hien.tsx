"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
/** Cho các khối có lớp `hien` trượt vào khi cuộn tới. Máy tắt hiệu ứng, hoặc trình duyệt không chạy được, thì mọi thứ hiện sẵn. */
export function HienDan() {
  const path = usePathname();
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const o = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add("da-hien"); o.unobserve(e.target); } }, { rootMargin: "0px 0px -8% 0px" }), take = () => document.querySelectorAll<HTMLElement>(".hien:not(.da-hien, .cho-hien)").forEach((e) => { if (e.getBoundingClientRect().top < innerHeight) e.classList.add("da-hien"); else { e.classList.add("cho-hien"); o.observe(e); } });
    take();
    const m = new MutationObserver(take); m.observe(document.body, { childList: true, subtree: true });
    return () => { o.disconnect(); m.disconnect(); };
  }, [path]);
  return null;
}
