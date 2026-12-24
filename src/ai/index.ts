import { z } from "zod";
import { acceptAiPicks, howMany, suggestByRule, type DishInfo, type Eater, type Suggestion } from "@/domain/dishes";
import { parseVoice, sanitizeDraft, type VoiceDraft } from "@/domain/voice";
import { anthropicProvider } from "./anthropic";
import type { AiProvider } from "./provider";

export function getAi(): AiProvider | null {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  return key ? anthropicProvider(key, process.env.AI_MODEL?.trim() || "claude-opus-5-6") : null;
}
const logFailure = (what: string, e: unknown) => console.warn(`[AI] ${what} không dùng được, chuyển sang luật:`, e instanceof Error ? e.message.slice(0, 200) : "lỗi lạ");

const Picks = z.object({ picks: z.array(z.object({ dish_id: z.string(), intro: z.string() })) });
/** AI chỉ xếp và viết lời giới thiệu trong danh sách `allowed` (đã loại món dị ứng bằng luật từ trước). */
export async function chooseDishes(ai: AiProvider | null, o: { eater: Eater; allowed: Suggestion[]; dishes: DishInfo[]; boosted: string[]; cropName: (id: string) => string }): Promise<{ picks: Suggestion[]; by: "ai" | "luat" }> {
  const rule = () => ({ picks: suggestByRule(o.eater, o.allowed, o.dishes, o.boosted), by: "luat" as const });
  if (!ai || o.allowed.length < 3) return rule();
  try {
    const n = howMany(o.eater.meals_per_week), info = new Map(o.dishes.map((d) => [d.id, d]));
    const r = await ai.json({
      schema: Picks,
      system: "Bạn chọn món rau cho bữa cơm gia đình Việt. Chỉ chọn trong danh sách được đưa, trả đúng dish_id. Mỗi món viết một câu giới thiệu tiếng Việt dưới 20 từ, nói về mùi vị hoặc cách ăn. Không nói rau chữa bệnh hay có lợi cho sức khỏe. Không nêu số lượng rau.",
      user: JSON.stringify({ so_mon_can_chon: n, khau_vi: o.eater.tastes, uu_tien_dung_rau: o.boosted.map(o.cropName), danh_sach: o.allowed.map((a) => ({ dish_id: a.dishId, ten: info.get(a.dishId)!.name, kieu: info.get(a.dishId)!.tags, rau: o.cropName(a.cropId) })) }),
    });
    const picks = acceptAiPicks(r.picks, o.allowed);
    return picks.length >= 3 ? { picks, by: "ai" } : rule();
  } catch (e) { logFailure("Gợi ý món", e); return rule(); }
}

const Draft = z.object({
  kind: z.enum(["sow", "water", "fertilize", "spray", "harvest", "note"]), crop_id: z.string().nullable(), plot_number: z.number().nullable(), area_m2: z.number().nullable(), kg: z.number().nullable(),
  pesticide: z.string().nullable(), quarantine_days: z.number().nullable(), on: z.string(), note: z.string().nullable(),
});
/** Câu nói -> bản nháp. Không lưu gì ở đây. */
export async function draftFromVoice(ai: AiProvider | null, text: string, today: string, crops: { id: string; name: string }[]): Promise<{ draft: VoiceDraft; by: "ai" | "luat" }> {
  const input = text.trim().slice(0, 500), ids = crops.map((c) => c.id);
  if (ai) try {
    const raw = await ai.json({
      schema: Draft,
      system: `Bạn chuyển câu nói của nông dân Đà Nẵng thành bản ghi sổ tay. kind: sow = gieo lứa mới, water = tưới, fertilize = bón phân, spray = phun thuốc, harvest = hái, note = việc khác. crop_id chỉ lấy trong: ${crops.map((c) => `${c.id} (${c.name})`).join(", ")}. on là ngày làm việc đó, dạng YYYY-MM-DD; hôm nay là ${today}. 1 tạ = 100 kg, 1 yến = 10 kg. Điều gì người nói KHÔNG nói thì để null, tuyệt đối không đoán, nhất là tên thuốc và số ngày cách ly.`,
      user: input,
    });
    return { draft: sanitizeDraft(raw, ids, today), by: "ai" };
  } catch (e) { logFailure("Ghi sổ bằng giọng nói", e); }
  return { draft: sanitizeDraft(parseVoice(input, today), ids, today), by: "luat" };
}
