/** Bộ mẫu để sinh viên chấm đúng sai (giả định). Ngày gốc của bộ câu nói là 04/03/2026. */
import type { Eater } from "@/domain/dishes";
import type { VoiceDraft } from "@/domain/voice";

export const NGAY_GOC = "2026-03-04";
type Expect = Partial<VoiceDraft> & { kind: VoiceDraft["kind"] };
export const CAU_NOI: { cau: string; dung: Expect }[] = [
  { cau: "Hôm nay gieo cải ngọt ở luống 1, ba mươi mét vuông", dung: { kind: "sow", crop_id: "cai-ngot", plot_number: 1, area_m2: 30, on: "2026-03-04" } },
  { cau: "Sáng nay tôi xuống giống rau muống luống số 2", dung: { kind: "sow", crop_id: "rau-muong", plot_number: 2, on: "2026-03-04" } },
  { cau: "Hôm qua gieo mồng tơi 25 mét vuông", dung: { kind: "sow", crop_id: "mong-toi", area_m2: 25, on: "2026-03-03" } },
  { cau: "Trồng rau dền luống ba", dung: { kind: "sow", crop_id: "rau-den", plot_number: 3 } },
  { cau: "Ngày 1 tháng 3 gieo cải ngọt luống hai", dung: { kind: "sow", crop_id: "cai-ngot", plot_number: 2, on: "2026-03-01" } },
  { cau: "Tưới nước cho luống 1 rồi", dung: { kind: "water", plot_number: 1 } },
  { cau: "Chiều qua tưới rau muống", dung: { kind: "water", crop_id: "rau-muong", on: "2026-03-03" } },
  { cau: "Vừa tưới mùng tơi xong", dung: { kind: "water", crop_id: "mong-toi" } },
  { cau: "Bón phân cho cải ngọt luống 1", dung: { kind: "fertilize", crop_id: "cai-ngot", plot_number: 1 } },
  { cau: "Hôm kia bón phân chuồng hoai cho rau dền", dung: { kind: "fertilize", crop_id: "rau-den", on: "2026-03-02" } },
  { cau: "Rải phân hữu cơ luống hai", dung: { kind: "fertilize", plot_number: 2 } },
  { cau: "Phun chế phẩm tỏi ớt cho cải ngọt, cách ly 7 ngày", dung: { kind: "spray", crop_id: "cai-ngot", pesticide: "chế phẩm tỏi ớt", quarantine_days: 7 } },
  { cau: "Hôm qua xịt thuốc sinh học BT luống 2 cách ly ba ngày", dung: { kind: "spray", plot_number: 2, pesticide: "sinh học bt", quarantine_days: 3, on: "2026-03-03" } },
  { cau: "Phun thuốc sâu cho rau muống", dung: { kind: "spray", crop_id: "rau-muong", pesticide: null, quarantine_days: null } },
  { cau: "Hái được 20 ký cải ngọt", dung: { kind: "harvest", crop_id: "cai-ngot", kg: 20 } },
  { cau: "Sáng nay thu hoạch rau muống luống 1 được mười lăm cân", dung: { kind: "harvest", crop_id: "rau-muong", plot_number: 1, kg: 15 } },
  { cau: "Cắt hai mươi lăm ký rau dền hôm qua", dung: { kind: "harvest", crop_id: "rau-den", kg: 25, on: "2026-03-03" } },
  { cau: "Hái mồng tơi được nửa tạ", dung: { kind: "harvest", crop_id: "mong-toi", kg: 50 } },
  { cau: "Lá cải bị sâu ăn lỗ chỗ, cần theo dõi", dung: { kind: "note", crop_id: "cai-ngot" } },
  { cau: "Mưa lớn, luống 3 bị ngập một góc", dung: { kind: "note", plot_number: 3 } },
];
/** Câu khó: giọng địa phương, việc chưa làm, số nói tắt. Bộ luật cũ chỉ đúng 15 trên 22 câu này; bộ mới sửa theo chính các câu này nên phải đúng hết. */
export const CAU_KHO: { cau: string; dung: Expect }[] = [
  { cau: "Bữa ni tui hái được ba mươi lăm ký rau muống ở luống hai", dung: { kind:"harvest", crop_id:"rau-muong", kg:35, plot_number:2 } },
  { cau: "Luống 1 cải ngọt cắt bán được một trăm hai mươi ký", dung: { kind:"harvest", crop_id:"cai-ngot", kg:120, plot_number:1 } },
  { cau: "Thu hoạch mùng tơi mười hai ký rưỡi", dung: { kind:"harvest", crop_id:"mong-toi", kg:12.5 } },
  { cau: "Hôm qua phun Abamectin luống 3, nhãn ghi cách ly một tuần", dung: { kind:"spray", pesticide:"abamectin", quarantine_days:7, plot_number:3, on:"2026-03-03" } },
  { cau: "Xịt thuốc trừ sâu sinh học cho cải ngọt luống 2, cách ly 5 ngày", dung: { kind:"spray", crop_id:"cai-ngot", quarantine_days:5, plot_number:2 } },
  { cau: "Mới gieo dền đỏ hai mươi mét vuông luống ba", dung: { kind:"sow", crop_id:"rau-den",area_m2:20, plot_number:3 } },
  { cau: "Gieo cải thìa luống 1", dung: { kind:"sow", crop_id:null, plot_number:1 } },
  { cau: "Sáng ni tưới hết ba luống", dung: { kind:"water", plot_number:null } },
  { cau: "Bón NPK cho rau dền luống 1 hôm kia", dung: { kind:"fertilize", crop_id:"rau-den", plot_number:1, on:"2026-03-02" } },
  { cau: "Tưới đẫm luống 4", dung: { kind:"water", plot_number:4 } },
  { cau: "Thứ hai vừa rồi gieo rau muống ba chục mét vuông", dung: { kind:"sow", crop_id:"rau-muong",area_m2:30, on:"2026-03-02" } },
  { cau: "Chủ nhật tuần trước hái hai tạ rưỡi rau muống", dung: { kind:"harvest", kg:250, on:"2026-03-01" } },
  { cau: "Rau dền bị rầy, chưa phun gì", dung: { kind:"note", crop_id:"rau-den" } },
  { cau: "Hái hai cân mồng tơi biếu hàng xóm", dung: { kind:"harvest", crop_id:"mong-toi", kg:2 } },
  { cau: "Ngày 25/2 xuống giống cải ngọt luống 2, 25 mét", dung: { kind:"sow", crop_id:"cai-ngot",area_m2:25, plot_number:2, on:"2026-02-25" } },
  { cau: "Chưa tưới luống 2", dung: { kind:"note", plot_number:2 } },
  { cau: "Luống 2 tưới xong rồi, bón thêm phân bò", dung: { kind:"fertilize", plot_number:2 } },
  { cau: "Phun nước rửa lá luống 1", dung: { kind:"water", plot_number:1 } },
  { cau: "Dự định mai gieo cải ngọt", dung: { kind:"note", crop_id:"cai-ngot" } },
  { cau: "Cắt cỏ quanh luống 3", dung: { kind:"note", plot_number:3 } },
  { cau: "Hái rau muống được một ký hai", dung: { kind:"harvest", crop_id:"rau-muong", kg:1.2 } },
  { cau: "Trồng dặm lại chỗ chết ở luống 1", dung: { kind:"note", plot_number:1 } },
];
const ho = (size: number, tastes: string[], avoid: string[], meals_per_week: number): Eater => ({ size, tastes, avoid, meals_per_week });
export const HO_MAU: Eater[] = [
  ho(2, ["canh"], [], 5), ho(4, ["xào"], [], 5), ho(3, ["luộc", "thanh đạm"], ["tôm"], 4), ho(5, ["canh", "xào"], ["đậu phộng"], 7), ho(1, [], [], 3),
  ho(4, ["chay"], ["thịt", "hải sản"], 6), ho(6, ["đậm đà"], [], 5), ho(3, ["canh"], ["cua", "tôm"], 5), ho(2, ["xào"], ["trứng"], 4), ho(4, ["lẩu"], [], 3),
  ho(5, ["canh"], ["cá"], 6), ho(3, ["gỏi"], [], 4), ho(2, ["chay"], ["đậu nành"], 5), ho(4, ["luộc"], ["mong toi"], 5), ho(3, ["xào"], ["rau dền"], 5),
  ho(7, ["canh", "luộc"], [], 7), ho(4, [], ["tôm", "cua", "cá", "đậu phộng", "trứng"], 5), ho(2, ["chua"], [], 4), ho(3, ["thanh đạm"], ["bột mì"], 5), ho(5, ["xào", "đậm đà"], ["hai san"], 6),
];
/** Số kg rau giả định khi chấm gợi ý món. */
export const RAU_MAU: Record<string, number> = { "cai-ngot": 30, "rau-muong": 20, "mong-toi": 12, "rau-den": 8 };
