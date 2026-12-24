/** Cứu khi điều phối quên mật khẩu: npm run cap-mat-khau -- 0905123456 (tắt web trước nếu dùng dữ liệu trong máy). */
import "./moi-truong";
import { openReal } from "@/data/open";
import { issuePassword } from "@/services/accounts";
import { cleanPhone } from "@/services/people";
const db = openReal();
(async () => {
  const phone = cleanPhone(process.argv[2] ?? ""), a = (await db.system((r) => r.list("accounts", { phone })))[0];
  if (!a) throw new Error(`Không có tài khoản nào dùng số ${phone}.`);
  const boss = (await db.system((r) => r.list("users", { role: "coordinator" })))[0], x = await issuePassword(db, { ...boss, name: "Lệnh cấp mật khẩu trên máy chủ" }, a.id);
  console.log(`Mật khẩu tạm của ${x.name} (${x.phone}): ${x.password}\nVào web sẽ được yêu cầu đổi ngay.`);
})().catch((e) => { console.error((e as Error).message); process.exitCode = 1; }).finally(() => db.end());
