/** Màu và cách viết số của biểu đồ, dùng chung cho máy chủ và trình duyệt. Bốn màu đã kiểm tra với người mù màu. */
export const MAU = ["#1d6b3f", "#c77d0a", "#2f74c0", "#b0487a"] as const;
export type Fmt = "kg" | "tien" | "don" | "phan-tram" | "do" | "dong-kg";
export const vn = (n: number, d = 1) => n.toLocaleString("vi-VN", { maximumFractionDigits: d });
export const doc = (n: number, f: Fmt) => (f === "kg" ? `${vn(n)} kg` : f === "tien" ? `${vn(Math.round(n), 0)}đ` : f === "dong-kg" ? `${vn(Math.round(n), 0)}đ/kg` : f === "phan-tram" ? `${vn(n, 0)}%` : f === "do" ? `${vn(n, 0)}°` : `${vn(n, 0)} đơn`);
