// Chụp lại ảnh cho docs/HUONG_DAN_SU_DUNG.md.
// Cách chạy: mở bản xem thử với dữ liệu mới, rồi: WEB=http://localhost:3000 node tests/trinh-duyet/chup-huong-dan.cjs
const { chromium } = require("playwright"), sharp = require("sharp"), path = require("path");
const B = process.env.WEB || "http://localhost:3000", OUT = path.join(__dirname, "../../docs/anh-huong-dan");
(async () => {
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const vao = async (ten, may = false) => {
    const c = await b.newContext({ viewport: may ? { width: 1280, height: 800 } : { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: "reduce" }), p = await c.newPage();
    if (ten) { await p.goto(`${B}/dang-nhap`); const s = p.locator("select[name=id]").filter({ has: p.locator("option", { hasText: ten }) }); await s.selectOption({ index: await s.locator("option").evaluateAll((o, n) => o.findIndex((x) => x.textContent.includes(n)), ten) }); await s.locator("xpath=ancestor::form").locator("button").click(); await p.waitForURL((u) => !u.pathname.includes("dang-nhap")); }
    return p;
  };
  const chup = async (p, ten, duong, truoc) => { if (duong) await p.goto(B + duong, { waitUntil: "networkidle" }); if (truoc) await truoc(p); await p.waitForTimeout(500); await sharp(await p.screenshot()).jpeg({ quality: 72, mozjpeg: true }).toFile(path.join(OUT, `${ten}.jpg`)); };
  const vuon = (p) => p.waitForSelector("canvas[data-xong]", { state: "attached", timeout: 30000 });
  // Thời tiết lấy chậm hơn trang: tải lại vài lần cho có
  const troi = async (p) => { for (let i = 0; i < 5 && !(await p.getByText(/Open-Meteo, lấy/).count()); i++) { await p.waitForTimeout(1500); await p.reload({ waitUntil: "networkidle" }); } };
  const bam = (...ten) => async (p) => { for (const n of ten) await p.getByRole("button", { name: n }).first().click(); };
  const viec = [
    async () => { const p = await vao(null, true); await chup(p, "trang-chu", "/", vuon); await chup(p, "trang-chu-cach-ly", null, async (p) => { await p.evaluate(() => scrollTo({ top: document.querySelector("#chang-3").getBoundingClientRect().top + scrollY + 20, behavior: "instant" })); await p.waitForTimeout(2500); }); await chup(p, "web-rau", "/rau", vuon); },
    async () => { const p = await vao(null, true); await chup(p, "web-nau-gi", "/mon"); await chup(p, "web-hop-tac-xa", "/hop-tac-xa", vuon); },
    async () => { const p = await vao(null); await chup(p, "gia-dinh-dang-ky", "/dang-ky"); await chup(p, "htx-dang-ky", "/hop-tac-xa/dang-ky"); await chup(p, "mon-cach-nau", "/mon/canh-chua-muong"); await chup(p, "che-do-nau", null, async (p) => { await bam("Bắt đầu nấu")(p); for (let i = 0; i < 8 && !(await p.getByRole("button", { name: /Bấm giờ/ }).count()); i++) await p.getByRole("button", { name: "Bước sau" }).click(); await p.getByRole("button", { name: /Bấm giờ/ }).first().click(); await p.waitForTimeout(1500); }); },
    async () => { const p = await vao("Nhà Đào"); await chup(p, "gia-dinh-cho", "/cho", vuon); await chup(p, "gia-dinh-mon", "/cho/mon"); await chup(p, "gia-dinh-chi-tiet", "/rau/cai-ngot"); await chup(p, "gia-dinh-don", "/cho/don"); await chup(p, "gia-dinh-theo-doi", "/cho/don/DON-GH1", async (p) => { await p.waitForTimeout(1500); await p.evaluate(() => scrollTo(0, 250)); }); await chup(p, "gia-dinh-thuc-don", "/cho/thuc-don", async (p) => { await bam("Tiếp tục")(p); await bam("Tiếp tục")(p); await bam("Xếp thực đơn")(p); await p.getByRole("button", { name: "Sửa câu trả lời" }).waitFor(); await p.evaluate(() => scrollTo(0, 0)); }); },
    async () => { const p = await vao("Nguyễn Thị Mận"); await chup(p, "nong-ho-tong-quan", "/nong-ho", vuon); await chup(p, "nong-ho-mua-vu", "/nong-ho/mua-vu"); await chup(p, "nong-ho-gieo", "/nong-ho/gieo"); const m = await vao("Nguyễn Thị Mận", true); await chup(m, "nong-ho-ban-tin", "/nong-ho/ban-tin", troi); await chup(m, "nong-ho-so-lua", "/nong-ho/lua/L06", (p) => p.evaluate(() => scrollTo(0, 560))); },
    async () => { const p = await vao("Quản lý HTX Túy Loan"), m = await vao("Quản lý HTX Túy Loan", true); await chup(p, "htx-phieu", "/htx/phieu"); await chup(m, "htx-tong-quan", "/htx", vuon); await chup(m, "htx-may-lam-thay", "/htx/tu-dong"); await chup(p, "htx-gieo", "/htx/gieo", async (p) => { await p.getByRole("button", { name: /Tính (lại )?đề xuất/ }).click(); await p.waitForTimeout(1500); await p.evaluate(() => scrollTo(0, 0)); }); },
    async () => { const m = await vao("Điều phối", true); await chup(m, "dieu-phoi-tong-quan", "/dieu-phoi"); await chup(m, "dieu-phoi-dot", "/dieu-phoi/dot"); await chup(m, "dieu-phoi-moi-mua", "/dieu-phoi/tiep-thi"); await chup(m, "dieu-phoi-giao", "/dieu-phoi/giao"); await chup(m, "dieu-phoi-ket-noi", "/dieu-phoi/quan-ly/ket-noi"); const g = await vao(null); await chup(g, "nguoi-giao", "/giao/mau-nguoi-giao-2-xem-thu"); },
    async () => { const p = await vao("Nguyễn Thị Mận"); await p.setViewportSize({ width: 390, height: 1000 }); await chup(p, "nong-ho-noi", "/nong-ho/noi", async (p) => { await p.locator("textarea").first().fill("hái 12 ký cải ngọt luống 1 rồi tưới luôn"); await p.getByRole("button", { name: /Điền|Đọc|Hiểu|Xem/ }).first().click(); await p.waitForTimeout(1500); await p.evaluate(() => scrollTo(0, 99999)); }); },
  ];
  // Ba việc một lúc: vườn 3D vẽ bằng bộ xử lý thường nên chạy nhiều hơn sẽ chậm
  await Promise.all([0, 1, 2].map(async () => { while (viec.length) { const v = viec.shift(); await v().catch((e) => { console.log("HỎNG", e.message.slice(0, 200)); process.exitCode = 1; }); } }));
  await b.close(); console.log("Xong");
})();
