import { expect, it } from "vitest";
import { doDai, duongLat, luaNgay, MAU_LUA } from "@/domain/soi-lat";
it("sợi lạt đi qua mọi điểm neo, có vòng thắt khi cần", () => { const d = duongLat([{ x: 10, y: 0 }, { x: 200, y: 300 }, { x: 50, y: 700, vong: 20 }]); expect(d.startsWith("M10 0C")).toBe(true); expect(d).toContain("200 300"); expect(d).toContain("50 700c"); expect(duongLat([])).toBe(""); });
it("độ dài chỉ tăng khi cuộn xuống", () => { const b = [{ y: 0, dai: 0 }, { y: 100, dai: 120 }, { y: 300, dai: 400 }]; expect(doDai(b, -5)).toBe(0); expect(doDai(b, 150)).toBe(120); expect(doDai(b, 999)).toBe(400); });
it("không ngày nào vừa khóa vừa hái được", () => { for (let p = -0.2; p <= 1.2; p += 0.01) { const l = luaNgay(p); expect(l.khoa && l.haiDuoc).toBe(false); if (l.khoa) expect(l.con).toBeGreaterThan(0); } expect(luaNgay(MAU_LUA.phun / MAU_LUA.cuoi).khoa).toBe(true); expect(luaNgay(1).haiDuoc).toBe(true); });
