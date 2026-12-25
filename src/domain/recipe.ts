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

/** Bước rửa, cắt thì hiện ảnh rau tươi; các bước sau hiện ảnh món. */
export const isRawStep = (s: Pick<Step, "act">) => s.act === "rua" || s.act === "cat";
