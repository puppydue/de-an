import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Flash } from "@/ui/form";
import { RegisterWorker } from "@/ui/pwa";
import "./globals.css";
import "./vuon.css";
import "./viec.css";
import "./theo-bo.css";
import "./trang-chu.css";
import "./cam-ung.css";
import "./giao.css";
import "./dien-thoai.css";

export const metadata: Metadata = { title: { default: "Rau Ni, đặt rau từ khi còn trên luống", template: "%s, Rau Ni" }, description: "Đặt rau từ khi còn trên luống" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };
export const dynamic = "force-dynamic";

export default function Layout({ children }: { children: ReactNode }) { return <html lang="vi"><body>{children}<Flash /><RegisterWorker /></body></html>; }
