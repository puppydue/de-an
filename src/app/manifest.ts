import type { MetadataRoute } from "next";
/** Cho phép "Thêm vào màn hình chính" để mở như một ứng dụng. */
export default function manifest(): MetadataRoute.Manifest {
  return { name: "Chợ Luống", short_name: "Chợ Luống", description: "Đặt trước rau an toàn ở Đà Nẵng", lang: "vi", start_url: "/", display: "standalone", background_color: "#ffffff", theme_color: "#ffffff", icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }] };
}
