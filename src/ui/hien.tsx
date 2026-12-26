"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
/** Các khối tự hiện khi bạn lướt tới. `hien`: trượt lên. `hien-chu`: từng chữ nhô lên. `hien-anh`: ảnh mở ra. `hien-dan`: các con hiện lần lượt.
 * Khối đứng yên và hiện sẵn khi máy tắt hiệu ứng hoặc trình duyệt không chạy mã. */
const KHOI = ".hien, .hien-chu, .hien-anh, .hien-dan";
export function HienDan() {
  const path = usePathname();
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const hien = (e: Element) => { e.classList.add("da-hien"); o.unobserve(e); }, o = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting || e.boundingClientRect.top < 0) hien(e.target); }, { rootMargin: "0px 0px -12% 0px" });
    // Lấy cả khối đang chờ của lần trước: chuyển trang thì bộ theo dõi cũ đã tắt, không ai hiện chúng nữa.
    const lay = () => document.querySelectorAll(KHOI).forEach((e) => { if (e.classList.contains("da-hien")) return; if (!e.classList.contains("cho-hien")) { if (e.getBoundingClientRect().top < innerHeight * 0.88) return e.classList.add("da-hien"); e.classList.add("cho-hien"); } o.observe(e); });
    lay(); const m = new MutationObserver(lay); m.observe(document.body, { childList: true, subtree: true });
    return () => { o.disconnect(); m.disconnect(); };
  }, [path]);
  return null;
}
/** Dòng chữ lớn: lướt tới thì từng chữ nhô lên. */
export const ChuHien = ({ children, className = "", as: As = "h2" }: { children: string; className?: string; as?: "h1" | "h2" | "p" }) => <As className={`hien-chu ${className}`} aria-label={children}>{children.split(" ").flatMap((w, i) => [<span key={i} aria-hidden="true"><span style={{ transitionDelay: `${i * 70}ms` }}>{w}</span></span>, " "])}</As>;
