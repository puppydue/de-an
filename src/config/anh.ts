/**
 * Ảnh chụp thật, liệt kê trong anh.json. Đổi ảnh: chép tệp vào public/anh rồi sửa dòng tương ứng.
 * near = ảnh chỉ gần giống loại rau hoặc món đó, nên thay bằng ảnh tự chụp.
 */
import data from "./anh.json";
export interface Anh { src: string; alt: string; license: string; url: string; near?: boolean; pos?: string }
export const ANH = data as Record<string, Anh | undefined>;
