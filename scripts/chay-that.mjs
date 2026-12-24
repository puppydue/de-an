// Chạy bản thật trên máy này: dựng web (nếu code vừa đổi) rồi mở ở cổng 3000. Dùng: npm run chay-that
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const cua = process.env.PORT || "3000", win = process.platform === "win32", mau = process.argv.includes("--xem-thu");
const moiNhat = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((m, f) => Math.max(m, f.isDirectory() ? moiNhat(path.join(d, f.name)) : fs.statSync(path.join(d, f.name)).mtimeMs), 0);
const dau = ".next/BUILD_ID", canDung = !fs.existsSync(dau) || fs.statSync(dau).mtimeMs < Math.max(moiNhat("src"), moiNhat("public"), fs.statSync("package.json").mtimeMs, fs.statSync("next.config.ts").mtimeMs);
const env = { ...process.env, DATA_MODE: mau ? "demo" : "that" };
if (canDung) { console.log("Đang dựng web, đợi khoảng một phút…"); if (spawnSync("npx", ["next", "build"], { stdio: "inherit", shell: win, env }).status) process.exit(1); }
console.log(`\nMở trình duyệt vào http://localhost:${cua}   (bấm Ctrl+C để tắt)\n`);
const p = spawn("npx", ["next", "start", "-p", cua], { stdio: "inherit", shell: win, env });
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => p.kill(s));
p.on("close", (ma) => process.exit(ma ?? 0));
