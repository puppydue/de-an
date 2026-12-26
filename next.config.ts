import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["tesseract.js", "nodemailer", "pg", "@electric-sql/pglite", "web-push"],
  // Tệp tạo bảng được đọc lúc chạy, nên phải mang theo khi đưa lên máy chủ kiểu Vercel.
  outputFileTracingIncludes: { "/*": ["./supabase/migrations/*.sql", "./node_modules/@tesseract.js-data/vie/4.0.0_best_int/*", "./node_modules/tesseract.js/**", "./node_modules/tesseract.js-core/**"] },
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  async headers() {
    return [{ source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] }, {
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "same-origin" },
        { key: "Permissions-Policy", value: "camera=(), geolocation=(self), microphone=(self)" },
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
        { key: "Content-Security-Policy", value: `default-src 'self'; script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://tile.openstreetmap.org; connect-src 'self'${process.env.NODE_ENV === "development" ? " ws:" : ""}; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'` },
      ],
    }];
  },
};
export default config;
