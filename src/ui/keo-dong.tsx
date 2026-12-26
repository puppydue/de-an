"use client";
import { useRef, type RefObject } from "react";
/** Tay nắm ở mép trên của tấm trượt: kéo xuống quá tay thì đóng, thả sớm thì tấm bật về chỗ cũ. */
export function KeoDong({ box }: { box: RefObject<HTMLDialogElement | null> }) {
  const tu = useRef<number | null>(null), dat = (y: number | null) => { const e = box.current; if (!e) return; e.style.transition = y === null ? "" : "none"; e.style.translate = y === null ? "" : `0 ${Math.max(0, y)}px`; };
  return <div className="tay-keo" aria-hidden="true" onPointerDown={(e) => { tu.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (tu.current !== null) dat(e.clientY - tu.current); }} onPointerUp={(e) => { const d = e.clientY - (tu.current ?? e.clientY); tu.current = null; dat(null); if (d > 90) box.current?.close(); }} onPointerCancel={() => { tu.current = null; dat(null); }}><i /></div>;
}
