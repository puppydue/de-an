// Mượn tạm một địa chỉ công khai cho web đang chạy trên máy này, để SePay, Ahamove gọi vào được và nút trong email bấm được.
// Dùng: mở web bằng CHAY_THAT.bat trước, rồi chạy: npm run mo-ra-mang
// Chương trình làm cầu nối là cloudflared, chính chủ của Cloudflare, tải từ github.com/cloudflare/cloudflared.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const cua = process.env.PORT || "3000", kho = process.env.THU_MUC_DU_LIEU?.trim() || ".data", tep = path.join(kho, "dia-chi-mang.json"), win = process.platform === "win32";
fs.mkdirSync(kho, { recursive: true });
try { await fetch(`http://localhost:${cua}/api/suc-khoe`, { signal: AbortSignal.timeout(5000) }); } catch { console.log(`\nChưa thấy web ở http://localhost:${cua}. Hãy mở CHAY_THAT.bat trước, đợi web lên rồi chạy lại lệnh này.\n`); process.exit(1); }
/** Có sẵn trong máy thì dùng; chưa có thì tải một lần vào thư mục dữ liệu. */
async function lay() {
  const san = process.env.CLOUDFLARED || "cloudflared";
  if (spawnSync(san, ["--version"], { stdio: "ignore" }).status === 0) return san;
  const may = { "win32-x64": "windows-amd64.exe", "win32-arm64": "windows-amd64.exe", "linux-x64": "linux-amd64", "linux-arm64": "linux-arm64" }[`${process.platform}-${process.arch}`];
  if (!may) { console.log("\nMáy này cần cài cloudflared bằng tay. Mac: brew install cloudflared\n"); process.exit(1); }
  const dich = path.resolve(kho, win ? "cloudflared.exe" : "cloudflared");
  if (!fs.existsSync(dich)) {
    console.log("Lần đầu dùng, đang tải cloudflared (khoảng 50 MB)…");
    const r = await fetch(`https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-${may}`); if (!r.ok) { console.log(`Tải không được (${r.status}). Kiểm tra mạng rồi chạy lại.`); process.exit(1); }
    fs.writeFileSync(`${dich}.tam`, Buffer.from(await r.arrayBuffer())); fs.renameSync(`${dich}.tam`, dich); if (!win) fs.chmodSync(dich, 0o755);
  }
  return dich;
}
const p = spawn(await lay(), ["tunnel", "--no-autoupdate", "--url", `http://localhost:${cua}`], { stdio: ["ignore", "pipe", "pipe"] });
let url = "", dong = "";
const ghi = () => fs.writeFileSync(tep, JSON.stringify({ url, at: Date.now() })), xoa = () => { try { fs.unlinkSync(tep); } catch { /* chưa có */ } };
const nghe = (d) => {
  dong = (dong + d).slice(-4000); const m = /https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/.exec(dong);
  if (!m || url) return; url = m[0]; ghi(); setInterval(ghi, 30000).unref();
  console.log(`\n  Web đang mở ra mạng ở:\n\n    ${url}\n\n  Vào ${url}/dieu-phoi/quan-ly/ket-noi để chép địa chỉ webhook.\n  Ai có địa chỉ này cũng vào được trang web của bạn. Để cửa sổ này mở; bấm Ctrl+C là đóng lại.\n  Mỗi lần chạy là một địa chỉ mới, nên chỉ dùng để thử.\n`);
};
p.stdout.on("data", nghe); p.stderr.on("data", nghe);
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { xoa(); p.kill(); });
p.on("error", () => { console.log("Không chạy được cloudflared."); process.exit(1); });
p.on("close", (ma) => { xoa(); if (!url) console.log(`\nChưa mở được. Cloudflare báo:\n${dong.slice(-800)}`); process.exit(ma ?? 0); });
