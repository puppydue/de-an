"use client";
import { LocateFixed } from "lucide-react";
import { useRef, useState } from "react";
import { pinHome } from "@/app/hanh-dong";
import { ActionForm, Submit } from "./form";
/** Khách đứng ở nhà bấm một cái để người giao tới đúng cổng. Không ghim thì vẫn giao theo địa chỉ. */
export function GhimNha({ co }: { co: boolean }) {
  const [at, setAt] = useState({ lat: "", lng: "" }), [err, setErr] = useState(""), form = useRef<HTMLDivElement>(null);
  const lay = () => { setErr(""); navigator.geolocation?.getCurrentPosition((p) => { setAt({ lat: p.coords.latitude.toFixed(6), lng: p.coords.longitude.toFixed(6) }); setTimeout(() => form.current?.querySelector("form")?.requestSubmit()); }, () => setErr("Điện thoại chưa cho lấy vị trí. Bạn có thể bỏ qua, chợ vẫn giao theo địa chỉ."), { enableHighAccuracy: true, timeout: 15000 }); };
  return <section className="the-so"><h2 className="flex items-center gap-2"><LocateFixed className="size-6 text-la" aria-hidden="true" />Vị trí nhà</h2><p className="phu mt-1 text-sm">Đứng ở nhà rồi bấm, người giao sẽ tới đúng cổng. Chỉ người giao thấy, và chỉ lúc đang giao.</p><button type="button" className="nut nut-vien mt-3 w-full" onClick={lay}>{co ? "Ghim lại" : "Ghim vị trí đang đứng"}</button>{err && <p className="mt-2 text-ot">{err}</p>}<div ref={form}><ActionForm action={pinHome} hidden={at}><Submit className="hidden">Lưu</Submit></ActionForm></div>{co && <ActionForm action={pinHome} hidden={{ lat: "", lng: "" }}><Submit className="lien-nho">Bỏ vị trí</Submit></ActionForm>}</section>;
}
