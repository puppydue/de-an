"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
/** Tự tải lại số liệu của trang, ví dụ lúc chờ ngân hàng báo tiền vào. */
export function AutoRefresh({ seconds = 15 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) router.refresh(); }, seconds * 1000); return () => clearInterval(t); }, [router, seconds]);
  return null;
}
export function CopyButton({ text, label }: { text: string; label: string }) {
  return <button type="button" className="min-h-11 px-2 font-semibold text-la underline underline-offset-4" onClick={(e) => { const b = e.currentTarget; void navigator.clipboard?.writeText(text).then(() => { b.textContent = "Đã chép"; setTimeout(() => { b.textContent = label; }, 1500); }); }}>{label}</button>;
}
