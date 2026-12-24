"use client";
/** Ghi sổ khi mất mạng: giữ trong điện thoại, có mạng thì tự gửi. Mỗi lần ghi có một mã riêng nên gửi lại không bị trùng. */
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { addLog } from "@/app/hanh-dong";
import type { Result } from "./form";

interface Entry { key: string; user: string; at: string; data: Record<string, string>; error?: string }
const BOX = "cho-luong-cho-gui", WHO = "cho-luong-ai", CHANGED = "cho-luong-doi";
const load = (): Entry[] => { try { return JSON.parse(localStorage.getItem(BOX) ?? "[]"); } catch { return []; } };
const store = (list: Entry[]) => { localStorage.setItem(BOX, JSON.stringify(list)); window.dispatchEvent(new Event(CHANGED)); };
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");

export async function logAction(prev: Result, d: FormData): Promise<Result> {
  d.set("client_key", newKey());
  const keep = (): Result => {
    const data = Object.fromEntries([...d.entries()].filter((x): x is [string, string] => typeof x[1] === "string"));
    try { store([...load(), { key: data.client_key, user: localStorage.getItem(WHO) ?? "", at: new Date().toISOString(), data }]); return { ok: "Đang mất mạng. Đã giữ trong điện thoại, có mạng sẽ tự gửi." }; }
    catch { return { error: "Điện thoại hết chỗ lưu tạm. Bạn bỏ ảnh ra rồi ghi lại nhé." }; }
  };
  if (!navigator.onLine) return keep();
  try { return await addLog(prev, d); } catch (e) { if (e instanceof TypeError) return keep(); throw e; }
}
/** Dải báo số việc đang chờ gửi, đặt trên mọi trang của nông hộ. */
export function Outbox({ user }: { user: string }) {
  const [list, setList] = useState<Entry[]>([]), router = useRouter(), path = usePathname();
  const flush = useCallback(async () => {
    if (!navigator.onLine) return;
    let sent = 0;
    for (const e of load().filter((x) => x.user === user && !x.error)) {
      let r: Response;
      try { r = await fetch("/api/nhat-ky", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(e.data) }); } catch { break; }
      if (r.ok) { store(load().filter((x) => x.key !== e.key)); sent++; }
      else if (r.status === 400) { const { error } = await r.json(); store(load().map((x) => (x.key === e.key ? { ...x, error } : x))); }
      else break;
    }
    if (sent) router.refresh();
  }, [router, user]);
  useEffect(() => {
    localStorage.setItem(WHO, user);
    const show = () => setList(load().filter((x) => x.user === user));
    show(); void flush();
    const t = setInterval(() => { if (load().length) void flush(); }, 60000);
    window.addEventListener(CHANGED, show); window.addEventListener("online", flush);
    return () => { clearInterval(t); window.removeEventListener(CHANGED, show); window.removeEventListener("online", flush); };
  }, [flush, user]);
  // Nhờ service worker cất trang Mùa vụ để mở được khi mất mạng. Cất lại mỗi lần chuyển trang, để có cả lứa vừa gieo.
  useEffect(() => { void navigator.serviceWorker?.ready.then((r) => r.active?.postMessage({ keep: "/nong-ho" })).catch(() => undefined); }, [path]);
  if (!list.length) return null;
  const bad = list.filter((e) => e.error), wait = list.length - bad.length;
  return (
    <section aria-label="Việc chờ gửi" className="mb-5 grid gap-2">
      {wait > 0 && <div className="flex items-center gap-3 rounded-xl bg-[#fcf0d3] px-4 py-3 text-[#674600]"><p className="flex-1 font-semibold">{wait} việc đang giữ trong điện thoại, chờ có mạng để gửi.</p><button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => void flush()}>Gửi ngay</button></div>}
      {bad.map((e) => <div key={e.key} className="flex items-center gap-3 rounded-xl bg-[#fbe6e4] px-4 py-3 text-[#8f1c15]"><p className="flex-1"><b>Chưa ghi được một việc.</b> {e.error}</p><button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => store(load().filter((x) => x.key !== e.key))}>Bỏ việc này</button></div>)}
    </section>
  );
}
