// Chụp màn hình thật của chợ để đặt trong khung điện thoại trên website.
// Cách chạy: mở bản xem thử với dữ liệu mới, rồi: WEB=http://localhost:3000 node tests/trinh-duyet/chup-man-hinh.cjs
const { chromium } = require("playwright"), sharp = require("sharp"), fs = require("fs"), path = require("path");
const B = process.env.WEB || "http://localhost:3000", OUT = path.join(__dirname, "../../public/anh-app");
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const vao = async (name) => { const c = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, reducedMotion: "reduce" }), p = await c.newPage(); if (name) { await p.goto(`${B}/dang-nhap`); const s = p.locator("select[name=id]").filter({ has: p.locator("option", { hasText: name }) }); await s.selectOption({ index: await s.locator("option").evaluateAll((o, n) => o.findIndex((x) => x.textContent.includes(n)), name) }); await s.locator("xpath=ancestor::form").locator("button").click(); await p.waitForURL((u) => !u.pathname.includes("dang-nhap")); } return p; };
  const chup = async (p, id, url, before, y = 0) => { if (url) await p.goto(B + url, { waitUntil: "networkidle" }); if (before) await before(p); await p.evaluate((y) => { document.querySelector("[data-thanh-thu]")?.remove(); scrollTo(0, y); }, y); await p.waitForTimeout(500); await sharp(await p.screenshot()).resize(660).webp({ quality: 82 }).toFile(path.join(OUT, `${id}.webp`)); };
  await Promise.all([
    (async () => { const p = await vao("Nhà Đào"); await p.goto(B + "/cho"); await chup(p, "cho", null, null, await p.locator(".the-ban").first().evaluate((e) => e.getBoundingClientRect().top + scrollY - 190)); await chup(p, "don", "/cho/don/DON-GH1", (p) => p.waitForTimeout(1500), 250); await chup(p, "thuc-don", "/cho/thuc-don", async (p) => { await p.getByRole("button", { name: "Tiếp tục" }).click(); await p.getByRole("button", { name: "Tiếp tục" }).click(); await p.getByRole("button", { name: "Xếp thực đơn" }).click(); await p.getByRole("button", { name: "Sửa câu trả lời" }).waitFor(); }); })(),
    (async () => { const p = await vao(null); await chup(p, "soi-lua", "/rau/cai-ngot"); })(),
    (async () => { const p = await vao("Nguyễn Thị Mận"); await chup(p, "nong-ho", "/nong-ho"); await chup(p, "ghi-so", "/nong-ho/mua-vu"); await chup(p, "noi", "/nong-ho/noi"); })(),
    (async () => { const p = await vao("Phạm Văn Ổi"); await chup(p, "khoa-hai", "/nong-ho/lua/L07"); })(),
    (async () => { const p = await vao("Quản lý HTX La Hường"); await chup(p, "phieu", "/htx/phieu"); await chup(p, "tien-htx", "/htx/tien"); await chup(p, "gieo", "/htx/gieo", async (p) => { await p.getByRole("button", { name: "Tính đề xuất" }).click(); await p.waitForTimeout(1500); }); })(),
    (async () => { const p = await vao("Điều phối"); await chup(p, "dieu-phoi", "/dieu-phoi"); await chup(p, "viec-tu-dong", "/dieu-phoi/quan-ly/may-chu", null, 190); })(),
  ]);
  await b.close(); console.log(fs.readdirSync(OUT).length, "ảnh");
})();
