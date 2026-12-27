"use client";
/** Tải ảnh lên bằng cách chọn, chụp hoặc kéo thả. Nếu có `read`, máy đọc chữ trong ảnh và trả bản nháp để điền vào ô; người dùng vẫn sửa được. */
import { Camera, Check, RefreshCw, ScanText, type LucideIcon, DoorOpen, Trees } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Reading } from "@/ai";
import { readPhoto } from "@/app/hanh-dong";
import { shrink } from "./photo-input";
type Kind = Reading["kind"];
export function ThaAnh({ name, title, hint, Icon, hinh, read, onRead, className = "" }: { name?: string; title: string; hint?: string; Icon?: LucideIcon; /** Trang máy chủ không gửi được hàm sang đây, nên gọi biểu tượng bằng tên. */ hinh?: "vuon" | "cong"; read?: Kind; onRead?: (r: Reading) => /** Số ô đã điền. */ number; className?: string }) {
  const Hinh = Icon ?? (hinh === "vuon" ? Trees : hinh === "cong" ? DoorOpen : Camera);
  const [src, setSrc] = useState(""), [state, setState] = useState<"" | "doc" | "loi">(""), [text, setText] = useState(""), [over, setOver] = useState(false), input = useRef<HTMLInputElement>(null), turn = useRef(0);
  useEffect(() => { const f = input.current?.form, clear = () => { turn.current++; setSrc(""); setState(""); setText(""); }; f?.addEventListener("reset", clear); return () => f?.removeEventListener("reset", clear); }, []);
  const take = async (file?: File) => {
    if (!file) return;
    const me = ++turn.current;
    setText(""); setState("");
    let data = "";
    try { data = await shrink(file); } catch { setState("loi"); setText("Không mở được ảnh này. Bạn thử ảnh khác nhé."); return; }
    if (me !== turn.current) return;
    setSrc(data);
    if (!read || !onRead) return;
    setState("doc");
    let r: Reading | { error: string };
    // Ảnh để đọc chữ gửi lớn hơn ảnh để lưu, vì chữ nhỏ cần nét.
    try { r = await readPhoto(read, await shrink(file, 1900).catch(() => data)); } catch { r = { error: "Mạng chập chờn nên máy chưa đọc được. Bạn gõ tay giúp nhé." }; }
    if (me !== turn.current) return;
    if ("error" in r) { setState("loi"); setText(r.error); return; }
    if (r.nham) { setState("loi"); setText(`Ảnh này giống ${r.nham} hơn. Bạn xem lại có chụp nhầm không.`); if (r.kind !== "application") return; }
    const n = onRead(r); if (r.nham) return;
    setState(n ? "" : "loi");
    setText(n ? `Máy đã điền ${n} ô. ${r.kind !== "label" ? "" : r.draft.trongDanhMuc ? "Tên thuốc khớp danh mục của Bộ. " : "Tên này chưa thấy trong danh mục của Bộ, bạn so kỹ với bao bì. "}Bạn xem lại cho đúng.` : "Ảnh chưa rõ chữ. Chụp thẳng, đủ sáng, hoặc gõ tay giúp nhé.");
  };
  return (
    <div className={className}><label className="tha-anh h-full" data-keo={over ? 1 : 0} data-co={src ? 1 : 0} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }}>
      <input ref={input} type="file" accept="image/*" className="sr-only" aria-label={title} onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <><img src={src} alt={`Ảnh vừa chọn: ${title}`} className="hien-ra absolute inset-0 size-full object-cover" />{state === "doc" && <><span className="che-quet" /><span className="quet" /></>}<span className="absolute inset-x-2 bottom-2 flex items-center justify-center gap-2 rounded-xl bg-white/95 px-3 py-2 text-sm leading-tight font-semibold">{state === "doc" ? <><ScanText className="size-4.5 shrink-0 text-la" aria-hidden="true" />Máy đang đọc chữ…</> : <><RefreshCw className="size-4 shrink-0" aria-hidden="true" />Đổi ảnh</>}</span></>
        : <><span className="grid size-12 place-items-center rounded-full bg-white text-la shadow-sm"><Hinh className="size-6" aria-hidden="true" /></span><b className="mt-2.5 leading-tight font-semibold">{title}</b>{hint && <span className="phu mt-1 text-sm leading-snug">{hint}</span>}</>}</label>
      {name && <input type="hidden" name={name} value={src} />}
      <p role="status" className={text ? `mt-2 flex gap-2 text-[15px] font-medium ${state === "loi" ? "text-[#8f1c15]" : "text-la"}` : "sr-only"}>{text && state !== "loi" && <Check className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />}{state === "doc" ? "Máy đang đọc ảnh" : text}</p></div>
  );
}
/** Điền các ô có tên trong biểu mẫu và cho ô đó sáng lên để người dùng thấy máy vừa điền gì. Ô đã gõ tay thì không đè. */
export function dienO(form: HTMLFormElement | null, values: Record<string, string | number | null | undefined>): number {
  let n = 0;
  for (const [k, v] of Object.entries(values)) {
    const e = form?.elements.namedItem(k);
    if (v === null || v === undefined || v === "" || !(e instanceof HTMLInputElement || e instanceof HTMLTextAreaElement) || (e.value && e.dataset.may !== "1")) continue;
    e.value = String(v); e.dataset.may = "1"; e.classList.remove("o-nhay"); void e.offsetWidth; e.classList.add("o-may", "o-nhay"); n++;
    e.addEventListener("input", () => { delete e.dataset.may; e.classList.remove("o-may"); }, { once: true });
  }
  return n;
}
