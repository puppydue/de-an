// Chạy ba việc kiểm tra cùng lúc: kiểu dữ liệu, kiểm thử, build.
import { spawn } from "node:child_process";
const viec = { kieu: ["npx", "tsc", "--noEmit"], "kiem-thu": ["npx", "vitest", "run"], build: ["npx", "next", "build"] };
const ketQua = await Promise.all(Object.entries(viec).map(([ten, [lenh, ...ts]]) => new Promise((xong) => {
  const bd = Date.now(); let ra = "";
  const p = spawn(lenh, ts, { shell: process.platform === "win32" });
  p.stdout.on("data", (d) => (ra += d)); p.stderr.on("data", (d) => (ra += d));
  p.on("close", (ma) => { console.log(`\n=== ${ten}: ${ma === 0 ? "ĐẠT" : "LỖI"} (${((Date.now() - bd) / 1000).toFixed(0)}s)\n${ra.trim()}`); xong(ma); });
})));
process.exit(ketQua.some(Boolean) ? 1 : 0);
