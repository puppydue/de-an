/** Tạo hai bảng CSV để chấm tay: npm run bo-cham. Có ANTHROPIC_API_KEY thì chấm bản AI, không thì chấm bản luật. */
import fs from "node:fs";
import "./moi-truong";
import { chooseDishes, draftFromVoice, getAi } from "@/ai";
import { CAU_KHO, CAU_NOI, HO_MAU, NGAY_GOC, RAU_MAU } from "@/ai/bo-cham";
import { CROPS } from "@/config/gia-dinh";
import { DISHES, DISH_INGREDIENTS } from "@/data/seed-dishes";
import { allowedDishes } from "@/domain/dishes";
import { toCsv } from "@/domain/metrics";

const ai = getAi(), name = (id: string) => CROPS.find((c) => c.id === id)?.name ?? id, show = (o: object) => Object.entries(o).filter(([, v]) => v !== null).map(([k, v]) => `${k}=${v}`).join("; ");
async function main() {
  const said = [...CAU_NOI, ...CAU_KHO], voice = await Promise.all(said.map((c) => draftFromVoice(ai, c.cau, NGAY_GOC, CROPS)));
  const homes = await Promise.all(HO_MAU.map((eater) => chooseDishes(ai, { eater, allowed: allowedDishes(eater, DISHES, DISH_INGREDIENTS, RAU_MAU, name), dishes: DISHES, boosted: ["rau-muong"], cropName: name })));
  fs.mkdirSync("docs/cham", { recursive: true });
  fs.writeFileSync("docs/cham/cau_noi.csv", toCsv([["STT", "Câu nói mẫu", "Đáp án mong đợi", "Máy điền", "Cách làm", "Đúng/Sai (bạn chấm)", "Ghi chú"], ...said.map((c, i) => [i + 1, c.cau, show(c.dung), show(voice[i].draft), voice[i].by, "", ""])]));
  fs.writeFileSync("docs/cham/ho_mau.csv", toCsv([["STT", "Số người", "Khẩu vị", "Tránh", "Số bữa/tuần", "Món được gợi ý", "Cách làm", "Có món phải tránh? (bạn chấm)", "Hợp khẩu vị 1-5 (bạn chấm)", "Ghi chú"], ...HO_MAU.map((h, i) => [i + 1, h.size, h.tastes.join(", "), h.avoid.join(", "), h.meals_per_week, homes[i].picks.map((p) => `${DISHES.find((d) => d.id === p.dishId)!.name} (${p.grams} g ${name(p.cropId).toLowerCase()})`).join(" | "), homes[i].by, "", "", ""])]));
  console.log(`Đã ghi docs/cham/cau_noi.csv và docs/cham/ho_mau.csv. Dùng: ${ai ? ai.name : "cách thay thế theo luật (chưa có khóa AI)"}`);
}
void main();
