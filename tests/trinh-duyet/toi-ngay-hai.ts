/** Chỉ dùng khi kiểm thử: kéo ngày hái của đợt về hôm nay để đi tiếp, vì bản thật không tua ngày được. */
import { openReal } from "@/data/open";
import { vnDate } from "@/domain/dates";
if (!process.env.THU_MUC_DU_LIEU?.includes("cho-luong-thu")) throw new Error("Chỉ chạy trên thư mục kiểm thử");
const db = openReal(), today = vnDate(new Date());
db.write(async (w) => { for (const r of await w.list("sale_rounds")) await w.update("sale_rounds", r.id, { harvest_on: today, deliver_on: today }); }).finally(() => db.end());
