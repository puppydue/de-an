/** Theo dõi AI: ghi lại từng lần gọi, và tự nghỉ vài phút khi AI hỏng liên tiếp để người dùng khỏi phải chờ. */
import { getAi } from "@/ai";
import type { AiProvider } from "@/ai/provider";
import type { Database } from "@/data/db";
import { newId } from "./core";

const MAX_FAILS = 3, REST = 5 * 60000;
/** Nhớ trong máy chủ: tắt mở lại thì thử lại từ đầu. */
const state = { fails: 0, until: 0 };
export const aiResting = () => state.until > Date.now();
export const wakeAi = () => { state.fails = 0; state.until = 0; };
/** Lỗi rút gọn, không kèm nội dung đã gửi hay khóa. */
function shortError(e: unknown): string {
  const x = e as { status?: number; name?: string; message?: string };
  if (x.status === 401 || x.status === 403) return "Khóa AI sai hoặc hết quyền";
  if (x.status === 429) return "Hết lượt gọi AI, thử lại sau";
  if (x.status === 404) return "Tên mô hình AI chưa đúng";
  if (x.status && x.status >= 500) return `Dịch vụ AI đang lỗi (${x.status})`;
  if (x.status) return `AI từ chối yêu cầu (${x.status})`;
  if (/timed? ?out/i.test(`${x.name} ${x.message}`)) return "AI trả lời quá lâu";
  if (/connection|fetch|network/i.test(`${x.name} ${x.message}`)) return "Không nối được tới dịch vụ AI";
  if (x.message?.startsWith("AI dừng")) return x.message.slice(0, 80);
  return "AI trả lời sai khuôn";
}
export function trackedAi(db: Database, what: string, base: AiProvider | null = getAi()): AiProvider | null {
  if (!base || aiResting()) return null;
  return {
    name: base.name,
    async json(o) {
      const t = Date.now();
      let error: string | null = null;
      try { const r = await base.json(o); state.fails = 0; return r; }
      catch (e) { error = shortError(e); if (++state.fails >= MAX_FAILS) { state.until = Date.now() + REST; state.fails = 0; } throw e; }
      finally { const row = { id: newId("AI"), what, model: base.name, ok: !error, ms: Date.now() - t, error, created_at: new Date().toISOString() }; await db.write((w) => w.insert("ai_calls", row)).catch((e) => console.warn("[AI] không ghi được nhật ký:", (e as Error).message)); }
    },
  };
}
export async function aiReport(db: Database) {
  const list = await db.system((r) => r.list("ai_calls", undefined, 200)), from = new Date(Date.now() - 7 * 86400000).toISOString(), week = list.filter((x) => x.created_at >= from), good = week.filter((x) => x.ok).map((x) => x.ms).sort((a, b) => a - b);
  return { key: !!getAi(), model: getAi()?.name ?? null, resting: aiResting(), last: [...list].reverse().slice(0, 15), total: week.length, ok: good.length, typicalMs: good.length ? good[Math.floor(good.length / 2)] : null };
}
