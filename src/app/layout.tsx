import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = { title: { default: "Chợ Luống", template: "%s · Chợ Luống" }, description: "Đặt trước rau an toàn từ các hợp tác xã ở Đà Nẵng." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#12663a" };
export const dynamic = "force-dynamic";

export default function Layout({ children }: { children: ReactNode }) { return <html lang="vi"><body>{children}</body></html>; }
