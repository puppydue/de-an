"use client";
import { useEffect, useState } from "react";
import { dropPush, markNoticesRead, savePush } from "@/app/hanh-dong";

export function RegisterWorker() {
  useEffect(() => { if ("serviceWorker" in navigator && window.isSecureContext && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => undefined); }, []);
  return null;
}
export function MarkRead() { useEffect(() => { void markNoticesRead(); }, []); return null; }
const bytes = (s: string) => Uint8Array.from(atob((s + "=".repeat((4 - (s.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const b64 = (b: ArrayBuffer | null) => btoa(String.fromCharCode(...new Uint8Array(b ?? new ArrayBuffer(0)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
/** Bật, tắt thông báo ra màn hình khóa của máy này. */
export function PushToggle({ publicKey }: { publicKey: string }) {
  const [state, setState] = useState<"wait" | "none" | "on" | "off">("wait"), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { (async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !window.isSecureContext) return setState("none");
    const reg = await navigator.serviceWorker.getRegistration();
    setState((await reg?.pushManager.getSubscription()) ? "on" : "off");
  })().catch(() => setState("none")); }, []);
  const turn = async () => {
    setBusy(true); setMsg("");
    try {
      const reg = await navigator.serviceWorker.ready, old = await reg.pushManager.getSubscription();
      if (state === "on") { if (old) { await dropPush(old.endpoint); await old.unsubscribe(); } setState("off"); return; }
      if ((await Notification.requestPermission()) !== "granted") { setMsg("Máy chưa cho phép gửi thông báo. Bạn mở quyền thông báo cho trang này trong cài đặt trình duyệt."); return; }
      const sub = old ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(publicKey) }));
      const r = await savePush({ endpoint: sub.endpoint, p256dh: b64(sub.getKey("p256dh")), auth: b64(sub.getKey("auth")) });
      if (r.error) { await sub.unsubscribe(); setMsg(r.error); return; }
      setState("on"); setMsg("Máy này sẽ nhận thông báo.");
    } catch { setMsg("Chưa bật được thông báo trên máy này."); } finally { setBusy(false); }
  };
  if (state === "wait") return null;
  if (state === "none") return <p className="phu">Máy hoặc trình duyệt này chưa nhận được thông báo đẩy. Trên iPhone, hãy bấm Chia sẻ, chọn Thêm vào màn hình chính, rồi mở từ đó.</p>;
  return <><button type="button" className={`nut w-full sm:w-auto ${state === "on" ? "nut-vien" : ""}`} disabled={busy} onClick={turn}>{busy ? "Đang làm…" : state === "on" ? "Tắt thông báo trên máy này" : "Bật thông báo trên máy này"}</button>{msg && <p role="status" className="mt-2 font-semibold">{msg}</p>}</>;
}
