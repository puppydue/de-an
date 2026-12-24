import { GIA_DINH } from "@/config/gia-dinh";
import type { Database } from "@/data/db";
import type { User } from "@/data/types";
import { vnDate } from "@/domain/dates";
/** Trừ một lượt gọi AI trong ngày. Trả về false khi đã hết lượt: nơi gọi phải dùng cách theo luật. */
export async function spendAi(db: Database, user: User): Promise<boolean> {
  const day = vnDate(await db.now()), id = `${day}:${user.id}`;
  return db.write(async (w) => {
    const x = await w.get("ai_usage", id);
    if (!x) { await w.insert("ai_usage", { id, user_id: user.id, day, used: 1 }); return true; }
    if (x.used >= GIA_DINH.aiCallsPerDay) return false;
    await w.update("ai_usage", id, { used: x.used + 1 });
    return true;
  });
}
