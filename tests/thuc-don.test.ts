/** Thực đơn cả tuần, đọc bảng giá dán vào, nông hộ tự thêm luống, logo và giấy chứng nhận của HTX. */
import { beforeEach, describe, expect, it } from "vitest";
import { GIA_DINH } from "@/config/gia-dinh";
import { buildSeed } from "@/data/seed";
import { pricesInText, readPriceSheet } from "@/domain/bulletin";
import { maxOf } from "@/domain/basket";
import { addDays, diffDays } from "@/domain/dates";
import { containsAvoided } from "@/domain/dishes";
import { planWeek, readWish, restoreMenu, swapFor, type MenuInput, type MenuWish } from "@/domain/menu";
import * as Admin from "@/services/admin";
import * as Bulletin from "@/services/bulletin";
import { aiLikes, saveMenu } from "@/services/menu";
import { BENCHES, START, type Bench } from "./chung";

const seed = buildSeed(START), D = "2026-03-02", CROPS = seed.crops.map((c) => ({ id: c.id, name: c.name })), PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const wish = (x: Partial<MenuWish> = {}): MenuWish => ({ size: 4, days: [1, 2, 3, 4, 5, 6, 7], tray: "hai", tags: [], minutes: null, budget: null, avoid: [], skipCrops: [], ...x });
const input = (w: Partial<MenuWish> = {}, left = 30): MenuInput => ({
  wish: wish(w), from: D, hurry: [], dishes: seed.dishes.map((d) => ({ ...d, minutes: d.tags.includes("canh") ? 20 : 12 })), ingredients: seed.dish_ingredients,
  stock: seed.crops.map((c) => ({ key: `DOT:${c.id}`, cropId: c.id, name: c.name, deliverOn: D, left, price: c.price_per_kg, keep: GIA_DINH.fridgeDays[c.id] ?? GIA_DINH.fridgeDefault })),
});
const picks = (m: ReturnType<typeof planWeek>) => m.days.flatMap((d) => d.picks.map((p) => ({ ...p, date: d.date })));

describe("thực đơn cả tuần", () => {
  it("chỉ lấy rau chợ đang có, không quá số còn bán được, không lặp món", () => {
    for (const left of [30, 1.3, 0.6]) {
      const i = input({}, left), m = planWeek(i), all = picks(m);
      expect(m.days).toHaveLength(7); expect(new Set(all.map((p) => p.dishId)).size).toBe(all.length);
      for (const b of m.basket) expect(b.kg).toBeLessThanOrEqual(maxOf(b.left) + 1e-9);
      for (const p of all) { const s = i.stock.find((x) => x.key === p.stock)!; expect(s.cropId).toBe(p.cropId); expect(diffDays(p.date, s.deliverOn)).toBeLessThanOrEqual(s.keep); }
      expect(m.money).toBe(m.basket.reduce((t, b) => t + b.money, 0));
    }
  });
  it("không có rau thì để trống và nói vì sao", () => {
    const m = planWeek({ ...input(), stock: [] });
    expect(picks(m)).toHaveLength(0); expect(m.days.every((d) => d.missing)).toBe(true); expect(m.money).toBe(0);
  });
  it("món chưa duyệt không bao giờ lọt vào", () => {
    const i = input(), ids = i.dishes.slice(0, 10).map((d) => d.id);
    const m = planWeek({ ...i, dishes: i.dishes.map((d) => (ids.includes(d.id) ? { ...d, approved: false } : d)), liked: ids });
    expect(picks(m).some((p) => ids.includes(p.dishId))).toBe(false);
  });
  it("tránh tuyệt đối thứ dị ứng, rau không thích, món quá lâu, dù AI có thích món đó", () => {
    const avoid = ["tôm", "đậu nành"], i = input({ avoid, minutes: 15, skipCrops: ["cai-ngot"] }), m = planWeek({ ...i, liked: i.dishes.map((d) => d.id) });
    expect(picks(m).length).toBeGreaterThan(0);
    for (const p of picks(m)) { const d = i.dishes.find((x) => x.id === p.dishId)!; expect(containsAvoided(d, [], avoid)).toBe(false); expect(d.minutes).toBeLessThanOrEqual(15); expect(p.cropId).not.toBe("cai-ngot"); }
  });
  it("giữ đúng tiền rau và ngày nấu đã chọn", () => {
    const m = planWeek(input({ budget: 60000, days: [2, 5] }));
    expect(m.days.map((d) => d.date)).toEqual([addDays(D, 1), addDays(D, 4)]); expect(m.money).toBeLessThanOrEqual(60000);
    expect(planWeek(input({ budget: 10000, size: 8 })).days.some((d) => d.missing?.includes("tiền rau"))).toBe(true);
  });
  it("ưu tiên kiểu món nhà mình thích", () => {
    const share = (tags: string[]) => { const i = input({ tags, tray: "mot", days: [1, 3, 5] }); return picks(planWeek(i)).filter((p) => i.dishes.find((d) => d.id === p.dishId)!.tags.includes("luộc")).length; };
    expect(share(["luộc"])).toBeGreaterThan(0); expect(share(["luộc"])).toBeGreaterThanOrEqual(share([]));
  });
  it("đổi món chỉ đưa món khác còn đủ rau và cùng loại canh hay món rau", () => {
    const i = input(), m = planWeek(i), day = m.days.find((d) => d.picks.length === 2)!, soup = (id: string) => i.dishes.find((d) => d.id === id)!.tags.some((t) => t === "canh" || t === "lẩu");
    day.picks.forEach((p, n) => { const list = swapFor(i, m.days, day.date, n); expect(list.length).toBeGreaterThan(0); for (const x of list) { expect(x.dishId).not.toBe(p.dishId); expect(soup(x.dishId)).toBe(soup(p.dishId)); } });
  });
  it("mở lại thực đơn đã lưu: món hết rau thì bỏ ra và nêu tên", () => {
    const i = input(), m = planWeek(i), meals = m.days.map((d) => ({ date: d.date, dishes: d.picks.map((p) => ({ dishId: p.dishId, cropId: p.cropId })) }));
    const same = restoreMenu(i, meals); expect(same.lost).toEqual([]); expect(same.basket).toEqual(m.basket);
    const gone = m.basket[0].cropId, less = restoreMenu({ ...i, stock: i.stock.filter((s) => s.cropId !== gone) }, meals);
    expect(less.lost.length).toBeGreaterThan(0); expect(picks(less).some((p) => p.cropId === gone)).toBe(false);
  });
  it("đọc câu khách viết thành lựa chọn", () => {
    const tags = [...new Set(seed.dishes.flatMap((d) => d.tags))];
    expect(readWish("Nhà 4 người, thích canh, không ăn cá, nấu dưới 25 phút", tags, CROPS)).toMatchObject({ size: 4, tags: ["canh"], avoid: ["cá"], minutes: 25 });
    expect(readWish("Không thích rau dền, dị ứng tôm, khoảng 150k", tags, CROPS)).toMatchObject({ skipCrops: ["rau-den"], avoid: ["tôm"], budget: 150000 });
    expect(readWish("Sao cũng được", tags, CROPS)).toEqual({});
  });
});

describe("đọc giá", () => {
  it("bảng dán vào: hiểu nhiều cách ghi, bỏ dòng không chắc", () => {
    const x = readPriceSheet("Cải ngọt 22.000\nrau muống: 15-17\nMồng tơi 5.000/bó\nThịt heo 120.000", seed.crops);
    expect(x.rows).toEqual([{ cropId: "cai-ngot", price: 22000 }, { cropId: "rau-muong", price: 16000 }]); expect(x.skipped).toHaveLength(2);
  });
  it("bài báo: lấy giá theo kg, bỏ giá không gắn với rau", () => {
    const x = pricesInText("Rau muống 35.000 - 37.000 đồng/kg. Thịt bò 250.000 đồng/kg.", CROPS);
    expect(x).toHaveLength(1); expect(x[0]).toMatchObject({ cropId: "rau-muong", low: 35000, high: 37000 });
  });
});

describe.each(BENCHES)("lưu trên %s", (_n, make) => {
  let b: Bench;
  beforeEach(async () => { b = await make(); });
  const farmer = () => b.seed.users.find((u) => u.role === "farmer")!, home = () => b.seed.users.find((u) => u.role === "household")!, manager = () => b.seed.users.find((u) => u.role === "manager")!, boss = () => b.user("u-dieu-phoi");

  it("lưu thực đơn: bỏ món lạ, bỏ món có thứ dị ứng, ghi dị ứng vào hồ sơ", async () => {
    const me = home(), shrimp = b.seed.dishes.find((d) => containsAvoided(d, [], ["tôm"]))!, ok = b.seed.dishes.find((d) => d.approved && !containsAvoided(d, [], ["tôm"]))!;
    await saveMenu(b.db, me, JSON.stringify({ wish: wish({ avoid: ["tôm"] }), meals: [{ date: D, dishes: [{ dishId: ok.id, cropId: "cai-ngot" }, { dishId: shrimp.id, cropId: "cai-ngot" }, { dishId: "mon-la", cropId: "cai-ngot" }] }] }));
    const h = (await b.db.read(me, (r) => r.get("households", me.household_id!)))!;
    expect(h.menu!.meals).toEqual([{ date: D, dishes: [{ dishId: ok.id, cropId: "cai-ngot" }] }]); expect(h.avoid).toContain("tôm");
    await expect(saveMenu(b.db, me, "{hỏng")).rejects.toThrow("không đọc được"); await expect(saveMenu(b.db, me, JSON.stringify({ wish: { ...wish(), size: 0 }, meals: [] }))).rejects.toThrow("Số người"); await expect(saveMenu(b.db, farmer(), "{}")).rejects.toThrow();
    expect(await aiLikes(b.db, me, JSON.stringify({ text: "thích canh" }), null)).toEqual({ liked: [], by: "luat" });
  });
  it("nông hộ tự thêm luống của mình, HTX được báo, không đụng được luống hộ khác", async () => {
    const me = farmer(), add = { id: "", farmerId: "", name: "Luống mới sau nhà", areaM2: 24, restDays: 3, active: true }, id = await Admin.savePlot(b.db, me, add);
    const f = b.seed.farmers.find((x) => x.id === me.farmer_id)!, rows = await b.db.system((r) => r.list("plots", { farmer_id: f.id }));
    expect(rows.find((p) => p.name === add.name)).toMatchObject({ area_m2: 24, cooperative_id: f.cooperative_id }); expect(id).toBeTruthy();
    await expect(Admin.savePlot(b.db, me, add)).rejects.toThrow("đã có luống"); await expect(Admin.savePlot(b.db, me, { ...add, name: "Luống 0", areaM2: 0 })).rejects.toThrow("Diện tích");
    const other = b.seed.plots.find((p) => p.farmer_id !== f.id)!; await expect(Admin.savePlot(b.db, me, { ...add, id: other.id, name: "Chiếm" })).rejects.toThrow();
    const mine = farmer(); await Admin.savePlot(b.db, mine, { ...add, name: "Luống lạ", farmerId: other.farmer_id }); expect((await b.db.system((r) => r.list("plots", { farmer_id: other.farmer_id }))).some((p) => p.name === "Luống lạ")).toBe(false);
    expect((await b.db.system((r) => r.list("audit_logs", { entity: "plot" }))).some((a) => a.reason?.includes("Luống mới sau nhà"))).toBe(true);
    const busy = b.seed.crop_batches.find((x) => x.status === "growing" && b.seed.plots.find((p) => p.id === x.plot_id)?.farmer_id === f.id)!, plot = b.seed.plots.find((p) => p.id === busy.plot_id)!;
    await expect(Admin.savePlot(b.db, me, { ...add, id: plot.id, name: plot.name, active: false, areaM2: plot.area_m2 })).rejects.toThrow("đang có rau");
  });
  it("logo và giấy chứng nhận: HTX tự khai, chỉ sửa HTX mình, có ghi lại", async () => {
    const me = manager(), blank = { id: "", logo: "", dropLogo: false, issuer: "", number: "", until: "", photo: "", dropCert: false };
    await expect(Admin.saveBrand(b.db, me, { ...blank, number: "VG-1" })).rejects.toThrow("nơi cấp");
    await Admin.saveBrand(b.db, me, { ...blank, logo: PNG, issuer: "Tổ chức thử nghiệm", number: "VG-1", until: "2027-01-31" });
    const get = () => b.db.system((r) => r.get("cooperatives", me.cooperative_id!)); let c = (await get())!;
    expect(c.logo_id).toBeTruthy(); expect(c.cert).toEqual({ issuer: "Tổ chức thử nghiệm", number: "VG-1", until: "2027-01-31", photo: null });
    expect((await b.db.system((r) => r.list("audit_logs", { entity: "cooperative" }))).some((a) => a.action === "Sửa logo, giấy chứng nhận")).toBe(true);
    await Admin.saveBrand(b.db, me, { ...blank, dropLogo: true, dropCert: true }); c = (await get())!; expect(c.logo_id).toBeNull(); expect(c.cert).toBeNull();
    const other = b.seed.cooperatives.find((x) => x.id !== me.cooperative_id)!; await Admin.saveBrand(b.db, me, { ...blank, id: other.id, issuer: "Mạo danh" }).catch(() => {});
    expect((await b.db.system((r) => r.get("cooperatives", other.id)))!.cert ?? null).toEqual(other.cert ?? null);
  });
  it("dán bảng giá: ghi từng loại, dòng không hiểu thì báo lại", async () => {
    const r = await Bulletin.addPriceSheet(b.db, boss(), { text: "Cải ngọt 21.000\nrau muống 15.000\n???", place: "Chợ đầu mối", on: "2026-03-04", kind: "thu-mua" });
    expect(r.added).toBe(2); expect(r.skipped).toEqual(["???"]);
    await expect(Bulletin.addPriceSheet(b.db, boss(), { text: "không có gì", place: "Chợ", on: "2026-03-04", kind: "le" })).rejects.toThrow("Chưa đọc được"); await expect(Bulletin.addPriceSheet(b.db, home(), { text: "Cải ngọt 21.000", place: "Chợ", on: "2026-03-04", kind: "le" })).rejects.toThrow();
  });
});
