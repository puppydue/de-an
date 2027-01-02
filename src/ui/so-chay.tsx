"use client";
/** Con số đếm lên khi vừa lướt tới. Chỉ dùng cho con số chính của trang. Máy tắt chuyển động thì hiện luôn số cuối. */
import { useEffect, useLayoutEffect as layout, useState } from "react";
import CountUp from "./react-bits/CountUp";
const useLayoutEffect = typeof window === "undefined" ? useEffect : layout;
let daMo = false;
/** Tách "1.704.000đ" thành 1704000 và "đ". Số có phần lẻ, hoặc không phải số, thì để yên như chữ. */
export function tachSo(t: string): { so: number; duoi: string } | null { const m = /^(\d{1,3}(?:\.\d{3})+|\d+)(?![\d.,/])(.*)$/.exec(t.trim()); return m ? { so: Number(m[1].replace(/\./g, "")), duoi: m[2] } : null; }
export function SoChay({ children }: { children: string }) {
  const x = tachSo(children), [chay, setChay] = useState(false);
  // Lần đầu mở web thì số đã hiện sẵn từ máy chủ, chạy lại sẽ bị giật. Chỉ đếm khi chuyển trang.
  useLayoutEffect(() => { if (daMo && !matchMedia("(prefers-reduced-motion: reduce)").matches) setChay(true); const t = setTimeout(() => { daMo = true; }, 400); return () => clearTimeout(t); }, []);
  if (!x || x.so < 2 || !chay) return <>{children}</>;
  return <CountUp key={children} to={x.so} from={Math.floor(x.so * 0.6)} separator="." suffix={x.duoi} duration={0.9} mode="count" easing="easeOut" />;
}
