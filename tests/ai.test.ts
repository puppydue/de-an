import { describe, expect, it } from "vitest";
import { chooseDishes, draftFromVoice } from "@/ai";
import { CAU_KHO, CAU_NOI, HO_MAU, NGAY_GOC, RAU_MAU } from "@/ai/bo-cham";
import type { AiProvider } from "@/ai/provider";
import { CROPS } from "@/config/gia-dinh";
import { DISHES, DISH_INGREDIENTS } from "@/data/seed-dishes";
import { allowedDishes, basketFromDishes, containsAvoided, howMany, isMedicalClaim } from "@/domain/dishes";
import { digits, guessBatch, parseVoice, sanitizeDraft } from "@/domain/voice";

const name = (id: string) => CROPS.find((c) => c.id === id)!.name, dish = (id: string) => DISHES.find((d) => d.id === id)!;
const fake = (answer: unknown): AiProvider => ({ name: "giả", json: async ({ schema }) => schema.parse(answer) }), broken: AiProvider = { name: "hỏng", json: async () => { throw new Error("mất mạng"); } };
const eater = { size: 4, tastes: ["canh"], avoid: ["tôm"], meals_per_week: 5 }, allowed = allowedDishes(eater, DISHES, DISH_INGREDIENTS, RAU_MAU, name), base = { eater, allowed, dishes: DISHES, boosted: ["rau-muong"], cropName: name };

describe("mục 5 gợi ý món", () => {
  it("loại món dị ứng bằng luật, kể cả khai không dấu hay gọi tên khác", () => {
    expect(containsAvoided(dish("goi-muong-tom"), [], ["tôm"])).toBe(true); expect(containsAvoided(dish("goi-muong-tom"), [], ["Lạc"])).toBe(true); expect(containsAvoided(dish("canh-cua-mongtoi"), [], ["hải sản"])).toBe(true);
    expect(containsAvoided(dish("goi-muong-tom"), [], ["tom"])).toBe(true); expect(containsAvoided(dish("muong-xao-toi"), [], ["tôm"])).toBe(false);
    expect(containsAvoided({ ...dish("muong-xao-toi"), self_prep: ["cà chua"] }, [], ["cá"])).toBe(false); // cá khác cà
    expect(containsAvoided(dish("muong-xao-toi"), [], [""])).toBe(false);
  });
  it("20 hộ mẫu: 3–5 món, đều trong kho, không có thứ phải tránh", async () => {
    for (const h of HO_MAU) {
      const a = allowedDishes(h, DISHES, DISH_INGREDIENTS, RAU_MAU, name), r = await chooseDishes(null, { ...base, eater: h, allowed: a });
      expect(r.by).toBe("luat"); expect(r.picks.length).toBeGreaterThanOrEqual(3); expect(r.picks.length).toBeLessThanOrEqual(5);
      for (const p of r.picks) { expect(containsAvoided(dish(p.dishId), [name(p.cropId)], h.avoid)).toBe(false); expect(p.grams % h.size).toBe(0); }
    }
  });
  it("AI bịa mã món thì bỏ, nói rau chữa bệnh thì thay lời", async () => {
    const [x, y, z] = allowed;
    const r = await chooseDishes(fake({ picks: [{ dish_id: "mon-bia", intro: "Ngon" }, { dish_id: x.dishId, intro: "Giúp chữa tiểu đường" }, { dish_id: y.dishId, intro: "Thơm lừng" }, { dish_id: y.dishId, intro: "Trùng" }, { dish_id: z.dishId, intro: "" }] }), base);
    expect(r.by).toBe("ai"); expect(r.picks.map((p) => p.dishId)).toEqual([x.dishId, y.dishId, z.dishId]); expect(r.picks[0].intro).toBe(x.intro); expect(r.picks[1].intro).toBe("Thơm lừng");
    expect(r.picks[0].grams).toBe(x.grams);
  });
  it("AI hỏng hoặc trả quá ít thì dùng luật", async () => { expect((await chooseDishes(broken, base)).by).toBe("luat"); expect((await chooseDishes(fake({ picks: [] }), base)).by).toBe("luat"); expect((await chooseDishes(fake({ sai: 1 }), base)).by).toBe("luat"); });
  it("món dị ứng không bao giờ được đưa cho AI", async () => { let sent = ""; await chooseDishes({ name: "nghe", json: async ({ user }) => { sent = user; throw new Error(); } }, base); expect(sent).not.toContain("tôm"); expect(sent).toContain("danh_sach"); });
  it("rau hết thì không gợi ý món đó; kho món mẫu không nói chữa bệnh", () => { expect(allowedDishes(eater, DISHES, DISH_INGREDIENTS, { "rau-den": 5 }, name).every((a) => a.cropId === "rau-den")).toBe(true); expect(DISHES.some((d) => isMedicalClaim(d.intro))).toBe(false); });
  it("cộng giỏ rau, làm tròn lên 0,1 kg", () => { expect(basketFromDishes([{ cropId: "a", grams: 480 }, { cropId: "a", grams: 330 }, { cropId: "b", grams: 500 }])).toEqual([{ cropId: "a", kg: 0.9 }, { cropId: "b", kg: 0.5 }]); expect([howMany(1), howMany(4), howMany(14)]).toEqual([3, 4, 5]); });
});

describe("ghi sổ bằng giọng nói", () => {
  it.each(CAU_NOI)("$cau", async ({ cau, dung }) => expect((await draftFromVoice(null, cau, NGAY_GOC, CROPS)).draft).toMatchObject(dung));
  it.each(CAU_KHO)("câu khó: $cau", async ({ cau, dung }) => expect((await draftFromVoice(null, cau, NGAY_GOC, CROPS)).draft).toMatchObject(dung));
  it("đổi số chữ thành số", () => { expect(digits("hai mươi lăm ký")).toBe("25 ký"); expect(digits("mười hai cân")).toBe("12 cân"); expect(digits("luống ba, năm nay")).toBe("luống 3, năm nay"); });
  it("kết quả AI vẫn bị kiểm lại; không đoán tên thuốc", async () => {
    const bad = { kind: "spray", crop_id: "khoai", plot_number: -1, area_m2: null, kg: 1e9, pesticide: null, quarantine_days: 500, on: "2030-01-01", note: null };
    expect((await draftFromVoice(fake(bad), "x", NGAY_GOC, CROPS)).draft).toMatchObject({ crop_id: null, plot_number: null, kg: null, quarantine_days: null, pesticide: null, on: NGAY_GOC });
    expect((await draftFromVoice(broken, "tưới luống 1", NGAY_GOC, CROPS)).by).not.toBe("ai");
    expect(sanitizeDraft(parseVoice("tưới", NGAY_GOC), [], NGAY_GOC).kind).toBe("water");
  });
  it("chỉ tự chọn lứa khi chắc chắn một lứa", () => {
    const d = parseVoice("tưới cải ngọt", NGAY_GOC), l = [{ id: "A", crop_id: "cai-ngot", plot_number: 1 }, { id: "B", crop_id: "cai-ngot", plot_number: 2 }];
    expect(guessBatch(d, l)).toBeNull(); expect(guessBatch(parseVoice("tưới cải ngọt luống 2", NGAY_GOC), l)).toBe("B");
  });
});
