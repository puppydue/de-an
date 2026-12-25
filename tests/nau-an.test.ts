import { describe, expect, it } from "vitest";
import { RECIPES } from "@/data/recipes";
import { DISHES } from "@/data/seed-dishes";
import { ACTS, amountFor, clock, genericRecipe, isRawStep, soDep } from "@/domain/recipe";

const words = (r: { needs: { name: string }[]; season: string[]; steps: { title: string; text: string }[]; tip: string }) => [...r.needs.map((n) => n.name), ...r.season, ...r.steps.flatMap((s) => [s.title, s.text]), r.tip].join(" ").toLowerCase();
describe("công thức nấu", () => {
  it("món nào trong kho cũng có công thức, và không có công thức mồ côi", () => expect(Object.keys(RECIPES).sort()).toEqual(DISHES.map((d) => d.id).sort()));
  it.each(DISHES.map((d) => [d.name, d] as const))("%s: đủ bước, đủ thứ phải tự chuẩn bị", (_, d) => {
    const r = RECIPES[d.id], text = words(r);
    expect(r.steps.length).toBeGreaterThanOrEqual(3); expect(r.steps.every((s) => ACTS.includes(s.act) && s.title && s.text)).toBe(true); expect(r.needs.every((n) => n.per > 0)).toBe(true);
    for (const p of d.self_prep) expect(text, `${d.id} thiếu ${p}`).toContain(p.toLowerCase());
    expect(r.minutes, `${d.id} tổng phút`).toBeGreaterThanOrEqual(r.steps.reduce((t, s) => t + (s.minutes ?? 0), 0));
  });
  it("không nói rau chữa bệnh", () => { for (const [id, r] of Object.entries(RECIPES)) expect(words(r), id).not.toMatch(/chữa|trị |bệnh|bổ máu|giải độc|thanh nhiệt|mát gan|huyết áp|tiểu đường|giảm cân/); });
});
describe("tính lượng", () => {
  it("chia theo số người và làm tròn dễ đong", () => {
    expect(amountFor({ name: "thịt", per: 50, unit: "g" }, 3)).toBe("150 g"); expect(amountFor({ name: "gừng", per: 1, unit: "g" }, 1)).toBe("5 g");
    expect(amountFor({ name: "cà chua", per: 0.5, unit: "quả" }, 3)).toBe("2 quả"); expect(amountFor({ name: "tỏi", per: 1.5, unit: "tép" }, 4)).toBe("6 tép");
    expect(amountFor({ name: "dầu", per: 0.5, unit: "muỗng canh" }, 3)).toBe("1½ muỗng canh"); expect(amountFor({ name: "nước", per: 350, unit: "ml" }, 4)).toBe("1.400 ml");
  });
  it("viết phân số và đồng hồ", () => { expect(soDep(0.75)).toBe("¾"); expect(soDep(2)).toBe("2"); expect(clock(185)).toBe("3:05"); expect(clock(-4)).toBe("0:00"); });
});
describe("món mới chưa có công thức riêng", () => {
  it.each([["canh", "dun"], ["gỏi", "tron"], ["luộc", "luoc"], ["xào", "xao"]])("kiểu %s có bước %s", (tag, act) => { const r = genericRecipe([tag], "Rau dền", ["tôm"]); expect(r.generic).toBe(true); expect(r.steps.map((s) => s.act)).toContain(act); expect(words(r)).toContain("tôm"); });
});
describe("ảnh ở từng bước", () => {
  it("rửa, cắt thì hiện rau tươi; nấu, dọn thì hiện món", () => { expect(isRawStep({ act: "rua" })).toBe(true); expect(isRawStep({ act: "cat" })).toBe(true); expect(isRawStep({ act: "xao" })).toBe(false); expect(isRawStep({ act: "bay" })).toBe(false); });
});
