"use client";
import { useRef, type ReactNode } from "react";
import type { Luong } from "@/domain/vuon";
import { SanKhau, type BienLuong } from "./san-khau";
/** Vườn đứng ở một cảnh, làm phần mở đầu cho trang con. `trai`: chữ nằm bên trái nên tối bên trái. */
export function VuonDung({ luong, bien, canh, children, className = "", tinh, bienCao }: { tinh?: boolean; bienCao?: boolean; luong: Luong[]; bien?: BienLuong[]; canh: number; children: ReactNode; className?: string }) {
  const tai = useRef(canh);
  return <section className={`vuon-dung ${className}`} data-toi><SanKhau luong={luong} tai={tai} dau={canh} bien={bien} bienLuon bienCao={bienCao} tinh={tinh} className="absolute inset-0 -z-10" /><span className="vuon-che" />{children}</section>;
}
