/** Màu nền và màu chữ đi với từng loại rau, dùng ở trang chủ và trang Nấu gì. */
const MAU: Record<string, [nen: string, chu: string]> = { "cai-ngot": ["#ffd326", "#1f1b1d"], "mong-toi": ["#14592f", "#fff"], "rau-den": ["#7a1640", "#fff"], "rau-muong": ["#dcebc9", "#1f1b1d"] };
export const mauRau = (id: string): [string, string] => MAU[id] ?? ["#14592f", "#fff"];
