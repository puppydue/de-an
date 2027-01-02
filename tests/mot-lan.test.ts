import { expect, it } from "vitest";
import { getDb } from "@/data";
import { marketHome } from "@/services/dashboard";
it("mở phiên dữ liệu lồng nhau thì báo lỗi ngay, không treo", async () => {
  const db = getDb();
  await expect(db.system(async () => db.system(async () => 1))).rejects.toThrow("lồng nhau");
  await expect(Promise.all([db.system(async () => 1), db.system(async () => 2)])).resolves.toEqual([1, 2]);
});
it("trang tổng quan của điều phối không mở lồng", async () => {
  const db = getDb(), u = (await db.system((r) => r.list("users", { role: "coordinator" })))[0];
  expect((await marketHome(db, u)).flow).toHaveLength(6);
});
