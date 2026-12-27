/** Dựng dữ liệu cho bài thử tải trong một kho TRỐNG: dữ liệu mẫu (giả định), điều phối, 100 gia đình, mọi nông hộ và quản lý đều có tài khoản. In ra một dòng JSON. */
import { openReal } from "@/data/open";
import * as Acc from "@/services/accounts";
import { getSecrets } from "@/services/settings";
import { doiSoat } from "./doi-soat";
const MK = "thu-tai-rau-ni", SO = Number(process.env.SO_NHA ?? 100), so = (dau: string, n: number) => dau + String(n).padStart(10 - dau.length, "0");
(async () => {
  const db = openReal();
  try {
    await Acc.setup(db, { code: (await getSecrets(db)).setupCode, name: "Điều phối thử", phone: so("0909", 1), password: MK, sample: true, device: "thử tải" });
    const hash = await Acc.hashPassword(MK), now = await db.now(), lam: { phone: string; role: string; lua: string[] }[] = [{ phone: so("0909", 1), role: "coordinator", lua: [] }];
    await db.write(async (w) => {
      let n = 0; const lua = (await w.list("crop_batches")).filter((b) => !b.actual_harvest_on);
      for (const u of await w.list("users")) if (u.role === "farmer" || u.role === "manager") {
        const phone = so("0908", ++n), cua = lua.filter((b) => b.farmer_id === u.farmer_id).map((b) => b.id);
        await w.insert("accounts", { id: u.id, phone, password_hash: hash, must_change: false, failed: 0, locked_until: null, last_login_at: null, created_at: now.toISOString() });
        if (u.role === "manager" || cua.length) lam.push({ phone, role: u.role, lua: cua });
      }
    });
    const nha: string[] = [];
    for (let i = 1; i <= SO; i++) { await Acc.registerHousehold(db, { phone: so("0907", i), password: MK, name: `Nhà thử ${i}`, size: 1 + (i % 5), district: "Hải Châu", address: `${i} đường Thử`, consent: true, device: "thử tải" }); nha.push(so("0907", i)); }
    console.log(JSON.stringify({ mk: MK, nha, lam, dau: await doiSoat(db) }));
  } finally { await db.end(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
