import { z } from "zod";
import { thuNgay } from "@/domain/dates";
import { acceptAiPicks, howMany, suggestByRule, type DishInfo, type Eater, type Suggestion } from "@/domain/dishes";
import { inviteByRule, messageProblem, type InviteFacts, type Message } from "@/domain/invite";
import type { NamedCrop } from "@/domain/old-book";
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
export async function draftFromVoice(ai: AiProvider | null, text: string, today: string, crops: NamedCrop[]): Promise<{ draft: VoiceDraft; by: "ai" | "luat" }> {
  const input = text.trim().slice(0, 500), ids = crops.map((c) => c.id);
  if (ai) try {
    const raw = await ai.json({
      schema: Draft,
      system: `Bạn chuyển câu nói của nông dân Đà Nẵng thành bản ghi sổ tay. kind: sow = gieo lứa mới, water = tưới, fertilize = bón phân, spray = phun thuốc, harvest = hái, note = việc khác. crop_id chỉ lấy trong: ${crops.map((c) => `${c.id} (${[c.name, ...c.aliases].join(", ")})`).join(", ")}. on là ngày làm việc đó, dạng YYYY-MM-DD; hôm nay là ${today}. 1 tạ = 100 kg, 1 yến = 10 kg. Điều gì người nói KHÔNG nói thì để null, tuyệt đối không đoán, nhất là tên thuốc và số ngày cách ly.`,
      user: input,
    });
    return { draft: sanitizeDraft(raw, ids, today), by: "ai" };
  } catch (e) { logFailure("Ghi sổ bằng giọng nói", e); }
  return { draft: sanitizeDraft(parseVoice(input, today, crops), ids, today), by: "luat" };
}

const Invite = z.object({ title: z.string(), body: z.string() });
export interface Written extends Message { by: "ai" | "luat"; /** Vì sao không dùng câu của AI. */ note?: string }
/** AI viết lời mời từ các con số đã có. Bịa số, hứa hẹn, nói chữa bệnh thì bỏ và dùng câu mẫu. */
export async function draftInvite(ai: AiProvider | null, f: InviteFacts): Promise<Written> {
  const rule = (note?: string): Written => ({ ...inviteByRule(f), by: "luat", ...(note ? { note } : {}) });
  if (!ai) return rule();
  try {
    const r = await ai.json({
      schema: Invite,
      system: "Bạn viết tin nhắn ngắn mời gia đình ở Đà Nẵng đặt trước rau của hợp tác xã. Giọng gần gũi, câu ngắn, xưng chợ, gọi nhà mình. title dưới 60 ký tự, body từ 1 tới 3 câu, dưới 280 ký tự. Chỉ dùng đúng những con số, ngày, tên có trong dữ liệu. Không nói giảm giá, khuyến mãi, miễn phí. Không nói rau chữa bệnh hay tốt cho sức khỏe. Không nói hữu cơ, không hóa chất hay cam kết điều gì. Không dùng biểu tượng cảm xúc, không ghi đường dẫn.",
      user: JSON.stringify({ rau: f.crop, con_kg: f.leftKg, gia_mot_kg_dong: f.pricePerKg, ngay_hai: thuNgay(f.harvestOn), ngay_giao: thuNgay(f.deliverOn), dat_truoc: f.lockText, hop_tac_xa: f.cooperatives, mon_nau_duoc: f.dishes }),
    });
    const m = { title: r.title.trim(), body: r.body.trim().replace(/\s+/g, " ") }, problem = messageProblem(m, f);
    return problem ? rule(`Câu AI viết bị loại: ${problem}`) : { ...m, by: "ai" };
  } catch (e) { logFailure("Viết lời mời", e); return rule("AI đang không dùng được."); }
}
