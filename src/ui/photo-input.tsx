"use client";
import { useEffect, useRef, useState } from "react";
/** Thu nhỏ ảnh ngay trên điện thoại để gửi nhanh và nhẹ. */
export async function shrink(file: File, canh = 1100): Promise<string> {
  const img = await createImageBitmap(file), k = Math.min(1, canh / Math.max(img.width, img.height)), c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  for (const q of [0.75, 0.6, 0.45, 0.3]) { const s = c.toDataURL("image/jpeg", q); if (s.length < (canh > 1100 ? 780000 : 550000)) return s; }
  throw new Error("Ảnh quá lớn");
}
export function PhotoInput({ label = "Ảnh (không bắt buộc)", name = "photo" }: { label?: string; name?: string }) {
  const [photo, setPhoto] = useState(""), [err, setErr] = useState(""), file = useRef<HTMLInputElement>(null);
  useEffect(() => { const form = file.current?.form, clear = () => setPhoto(""); form?.addEventListener("reset", clear); return () => form?.removeEventListener("reset", clear); }, []);
  return (
    <label className="block"><span className="nhan">{label}</span>
      <input ref={file} className="block w-full py-2" type="file" accept="image/*" onChange={async (e) => { setErr(""); setPhoto(""); const f = e.target.files?.[0]; if (f) try { setPhoto(await shrink(f)); } catch { setErr("Không đọc được ảnh này."); } }} />
      <input type="hidden" name={name} value={photo} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photo && <img src={photo} alt="Ảnh vừa chọn" className="mt-1 h-28 rounded-lg" />}{err && <span className="text-ot">{err}</span>}
    </label>
  );
}
