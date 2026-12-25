/** Công thức nấu: chia lượng theo số người, cộng thời gian. Không đọc dữ liệu, chỉ tính. */
export const ACTS = ["rua", "cat", "uop", "xao", "dun", "luoc", "tron", "nem", "bay"] as const;
export type Act = (typeof ACTS)[number];
export const ACT_LABEL: Record<Act, string> = { rua: "Rửa", cat: "Cắt", uop: "Ướp", xao: "Xào", dun: "Nấu", luoc: "Luộc", tron: "Trộn", nem: "Nêm", bay: "Dọn" };
export type Unit = "g" | "ml" | "quả" | "tép" | "cây" | "vắt" | "muỗng canh" | "muỗng cà phê";
export interface Need { name: string; per: number; unit: Unit }
export interface Step { act: Act; title: string; text: string; /** Số phút bấm giờ; không có thì bước này không cần canh. */ minutes?: number }
export interface Recipe { /** Cả nấu lẫn sơ chế. */ minutes: number; level: "Dễ" | "Vừa"; needs: Need[]; /** Gia vị nêm theo miệng, không ghi lượng. */ season: string[]; steps: Step[]; tip: string; /** Cách nấu chung cho kiểu món, khi món chưa có công thức riêng. */ generic?: boolean }

const HALF: Record<string, string> = { "0.25": "¼", "0.5": "½", "0.75": "¾" };
/** 0.5 -> "½", 1.5 -> "1½", 12 -> "12". */
export function soDep(n: number): string { const whole = Math.floor(n), rest = HALF[String(n - whole)]; return rest ? `${whole || ""}${rest}` : n.toLocaleString("vi-VN"); }
/** Lượng cho cả nhà. Gam và ml làm tròn tới 5; đếm bằng quả, tép, vắt thì tròn lên số nguyên; muỗng tròn tới một phần tư. */
export function amountFor(n: Need, people: number): string {
  const x = n.per * people, r = n.unit === "g" || n.unit === "ml" ? Math.max(5, Math.round(x / 5) * 5) : n.unit.startsWith("muỗng") ? Math.max(0.25, Math.round(x * 4) / 4) : Math.max(1, Math.ceil(x - 1e-9));
  return `${soDep(r)} ${n.unit}`;
}
/** Đồng hồ: 185 giây -> "3:05". */
export const clock = (seconds: number) => `${Math.floor(Math.max(0, seconds) / 60)}:${String(Math.max(0, seconds) % 60).padStart(2, "0")}`;

/** Món điều phối mới thêm, chưa có công thức riêng: dùng cách nấu chung theo kiểu món. */
export function genericRecipe(tags: string[], crop: string, selfPrep: string[]): Recipe {
  const rau = crop.toLowerCase(), wash: Step = { act: "rua", title: `Rửa ${rau}`, text: "Nhặt bỏ lá úa và cọng già. Rửa từng lá dưới vòi, để ráo rồi cắt khúc vừa ăn." };
  const prep: Step[] = selfPrep.length ? [{ act: "cat", title: "Sơ chế phần còn lại", text: `Chuẩn bị ${selfPrep.join(", ")}.` }] : [];
  const end: Step = { act: "bay", title: "Dọn ra", text: "Nếm lại lần cuối, múc ra và ăn khi còn nóng." };
  const base = { level: "Dễ" as const, needs: [], season: ["muối"], generic: true };
  const has = (t: string) => tags.includes(t);
  if (has("gỏi")) return { ...base, minutes: 20, tip: "Trộn sát giờ ăn để rau còn giòn.", steps: [wash, ...prep, { act: "tron", title: "Trộn gỏi", text: "Cho rau vào tô lớn, rưới nước trộn chua ngọt, đảo nhẹ tay." }, end] };
  if (has("canh") || has("lẩu")) return { ...base, minutes: 25, tip: "Cho rau vào sau cùng để giữ màu xanh.", steps: [wash, ...prep, { act: "dun", title: "Nấu nước dùng", text: "Nấu phần thịt cá hoặc rau củ tới khi chín hẳn, hớt bọt.", minutes: 10 }, { act: "dun", title: `Cho ${rau} vào`, text: "Để nước sôi lại, thả rau, khuấy nhẹ tới khi rau chín.", minutes: 2 }, end] };
  if (has("luộc")) return { ...base, minutes: 15, tip: "Nước phải ngập rau và sôi mạnh.", steps: [wash, ...prep, { act: "luoc", title: `Luộc ${rau}`, text: "Đun nước sôi mạnh với chút muối, thả rau, lật một lần.", minutes: 3 }, end] };
  return { ...base, minutes: 15, tip: "Chảo thật nóng rồi mới cho rau.", steps: [wash, ...prep, { act: "xao", title: `Xào ${rau}`, text: "Xào phần thịt cá cho chín trước nếu có. Để lửa lớn, cho rau vào đảo nhanh tay.", minutes: 3 }, end] };
}

/** Thứ đang nằm trong nồi, trên thớt ở một bước, để vẽ đúng cảnh. "nuoc" = chỉ có nước hoặc nước chấm. */
export type Thing = "rau" | "thit" | "tom" | "ca" | "trung" | "dauhu" | "nam" | "mi" | "toi" | "cachua" | "carot" | "muop" | "nuoc";
export interface Scene { act: Act; thing: Thing; /** Món nước: dọn bằng tô. */ bowl: boolean }
const THINGS: [Thing, string[]][] = [["nuoc", ["mắm tôm"]], ["rau", ["rau", "cải", "mồng tơi", "gỏi", "nhúng", "canh"]], ["cachua", ["cà chua"]], ["carot", ["cà rốt"]], ["ca", ["cá"]], ["thit", ["thịt", "xương", "tóp mỡ"]], ["tom", ["tôm"]], ["trung", ["trứng"]], ["dauhu", ["đậu hũ"]], ["nam", ["nấm"]], ["mi", ["mì"]], ["muop", ["mướp"]], ["toi", ["tỏi"]], ["nuoc", ["nước", "chao", "me", "cua", "riêu", "mắm", "sôi", "gừng"]]];
const words = (t: string) => ` ${t.toLowerCase().replace(/[^\p{L}\s]/gu, " ").replace(/\s+/g, " ")} `;
/** Tên bước nói rõ thì theo tên; không thì theo thứ được nhắc trước tiên trong lời dẫn. Nêm và dọn thì món đã có rau. */
export function sceneOf(s: Pick<Step, "act" | "title" | "text">): Scene {
  const title = words(s.title), text = words(s.text), bowl = title.includes(" tô ") || text.includes(" múc rau và nước ");
  if (s.act === "nem" || s.act === "bay") return { act: s.act, thing: "rau", bowl };
  const named = THINGS.find(([, ws]) => ws.some((w) => title.includes(` ${w} `)))?.[0];
  const first = () => THINGS.map(([k, ws]) => [k, Math.min(...ws.map((w) => { const i = text.indexOf(` ${w} `); return i < 0 ? 1e9 : i; }))] as const).sort((a, b) => a[1] - b[1])[0];
  const f = first();
  return { act: s.act, thing: named ?? (f[1] < 1e9 ? f[0] : "rau"), bowl };
}
