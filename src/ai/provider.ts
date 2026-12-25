import type { ZodType } from "zod";

/**
 * Muốn đổi sang dịch vụ AI khác: viết một tệp mới có đúng một hàm `json` như dưới,
 * rồi đổi chỗ chọn trong src/ai/index.ts. Phần còn lại của ứng dụng không phải sửa.
 */
export interface AiProvider {
  name: string;
  /** Hỏi AI và nhận về dữ liệu đúng khuôn `schema`. Sai khuôn, quá giờ, bị từ chối đều ném lỗi. */
  json<T>(o: { system: string; user: string; schema: ZodType<T>; /** Ảnh kèm theo, đã mã hóa base64. */ image?: { mime: "image/jpeg" | "image/png" | "image/webp"; data: string } }): Promise<T>;
}
