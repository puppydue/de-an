// Chạy bản thật trên máy này: dựng web (nếu code vừa đổi) rồi mở ở cổng 3000. Dùng: npm run chay-that
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const cua = process.env.PORT || "3000", next = "node_modules/next/dist/bin/next", mau = process.argv.includes("--xem-thu");
// Vừa git pull mà có thêm thư viện thì tải cho đủ trước khi dựng web.
const goi = JSON.parse(fs.readFileSync("package.json", "utf8"));
if (Object.keys(goi.dependencies).some((t) => !fs.existsSync(`node_modules/${t}/package.json`))) { console.log("Có thư viện mới, đang tải, đợi chút…"); if (spawnSync("npm", ["install", "--no-save"], { stdio: "inherit", shell: true }).status) { console.log("Tải thư viện không được. Kiểm tra mạng rồi mở lại."); process.exit(1); } }
const moiNhat = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((m, f) => Math.max(m, f.isDirectory() ? moiNhat(path.join(d, f.name)) : fs.statSync(path.join(d, f.name)).mtimeMs), 0);
const dau = ".next/BUILD_ID", canDung = !fs.existsSync(dau) || fs.statSync(dau).mtimeMs < Math.max(moiNhat("src"), moiNhat("public"), fs.statSync("package.json").mtimeMs, fs.statSync("next.config.ts").mtimeMs);
const env = { ...process.env, DATA_MODE: mau ? "demo" : "that", NEXT_MANUAL_SIG_HANDLE: mau ? "" : "true" };
if (canDung) { console.log("Đang dựng web, đợi khoảng một phút…"); if (spawnSync(process.execPath, [next, "build"], { stdio: "inherit", env }).status) process.exit(1); }
console.log(`\nMở trình duyệt vào http://localhost:${cua}   (bấm Ctrl+C để tắt)\n`);
const p = spawn(process.execPath, [next, "start", "-p", cua], { stdio: "inherit", env });
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => p.kill(s));
p.on("close", (ma) => process.exit(ma ?? 0));
