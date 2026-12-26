import { expect, it } from "vitest";
import { tinhThu } from "@/domain/tinh-thu";
it("tính phần ế theo đúng số người xem nhập", () => { expect(tinhThu({ kg: 80, e: 25, gia: 18000, dot: 4 })).toEqual({ eDot: 20, eThang: 80, tienThang: 1440000, o: 5 }); expect(tinhThu({ kg: 80, e: 0, gia: 18000, dot: 4 }).tienThang).toBe(0); expect(tinhThu({ kg: -5, e: 150, gia: 1, dot: 1 }).eDot).toBe(0); });
