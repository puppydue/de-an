/** Phép tính ngày thuần túy, dùng chuỗi YYYY-MM-DD. */
const DAY = 86400000;
export const toUtc = (d: string) => Date.parse(d + "T00:00:00Z");
export const addDays = (d: string, n: number) => new Date(toUtc(d) + n * DAY).toISOString().slice(0, 10);
export const diffDays = (a: string, b: string) => Math.round((toUtc(a) - toUtc(b)) / DAY);
export const maxDate = (a: string, b: string | null) => (b && b > a ? b : a);
/** Thứ Hai của tuần chứa ngày d. */
export const mondayOf = (d: string) => addDays(d, -((new Date(toUtc(d)).getUTCDay() + 6) % 7));
export const monthOf = (d: string) => Number(d.slice(5, 7));
/** Ngày theo giờ Việt Nam (UTC+7). */
export const vnDate = (t: Date | string) => new Date(new Date(t).getTime() + 7 * 3600000).toISOString().slice(0, 10);
/** Thời điểm h giờ (giờ Việt Nam) của một ngày. */
export const vnTime = (d: string, hour: number) => new Date(toUtc(d) + (hour - 7) * 3600000).toISOString();
export const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toUtc(s)) && new Date(toUtc(s)).toISOString().slice(0, 10) === s;
/** "26/03" */
export const ngay = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const THU = ["chủ nhật", "thứ hai", "thứ ba", "thứ tư", "thứ năm", "thứ sáu", "thứ bảy"];
export const thuNgay = (d: string) => `${THU[new Date(toUtc(d)).getUTCDay()]} ${ngay(d)}`;
/** Viết hoa chữ đầu, dùng khi câu bắt đầu bằng ngày hoặc loại rau. */
export const hoaDau = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** "Thứ sáu 25/12", để đứng đầu dòng hoặc đứng một mình. */
export const ThuNgay = (d: string) => hoaDau(thuNgay(d));
/** "18:00 ngày 27/12", giờ Việt Nam */
export const gioNgay = (t: string) => { const v = new Date(new Date(t).getTime() + 7 * 3600000).toISOString(); return `${v.slice(11, 16)} ngày ${ngay(v)}`; };
/** Khối lượng: tính bằng gam (số nguyên) để không bị sai số thập phân. */
export const grams = (kg: number) => Math.round(kg * 1000);
export const kgOf = (g: number) => g / 1000;
/** Làm tròn XUỐNG 0,1 kg: không bao giờ báo dư hơn số thật. */
export const floorKg = (kg: number) => Math.floor(grams(kg) / 100) / 10;
export const roundKg = (kg: number) => grams(kg) / 1000;
export const soKg = (kg: number) => `${(Math.round(kg * 100) / 100).toLocaleString("vi-VN")} kg`;
export const tien = (d: number) => `${Math.round(d).toLocaleString("vi-VN")}đ`;
