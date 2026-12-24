/** Đọc .env.local cho các lệnh chạy trên máy bạn. */
import fs from "node:fs";
if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");
export const need = (name: string) => { const v = process.env[name]?.trim(); if (!v) { console.error(`Thiếu ${name} trong .env.local`); process.exit(1); } return v; };
