"use client";
import { Check, Copy } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
/** Tự tải lại số liệu của trang, ví dụ lúc chờ ngân hàng báo tiền vào. */
export function AutoRefresh({ seconds = 15 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) router.refresh(); }, seconds * 1000); return () => clearInterval(t); }, [router, seconds]);
  return null;
}
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false), I = done ? Check : Copy;
  return <button type="button" className={`nut w-full sm:w-auto ${done ? "nut-chon" : "nut-vien"}`} onClick={() => { void navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1800); }); }}><I className="size-5" aria-hidden="true" /><span aria-live="polite">{done ? "Đã chép" : label}</span></button>;
}
