import type { TableName, Tables, User } from "./types";

type Where<T> = { [K in keyof T]?: T[K] | readonly T[K][] };

export interface Reader {
  /** Lọc theo cột; truyền mảng nghĩa là "một trong các giá trị". `newest` = chỉ lấy bấy nhiêu dòng mới nhất (vẫn xếp cũ trước, mới sau). */
  list<T extends TableName>(table: T, where?: Where<Tables[T]>, newest?: number): Promise<Tables[T][]>;
  get<T extends TableName>(table: T, id: string): Promise<Tables[T] | null>;
}
export interface Writer extends Reader {
  insert<T extends TableName>(table: T, rows: Tables[T] | Tables[T][]): Promise<void>;
  update<T extends TableName>(table: T, id: string, patch: Partial<Tables[T]>): Promise<void>;
  /** Chỉ dùng cho phiên đăng nhập, đăng ký nhận tin, ảnh cũ và khi khách đòi xóa dữ liệu. Không dùng cho đơn, lứa, nhật ký. */
  remove<T extends TableName>(table: T, id: string): Promise<void>;
}
export interface Database {
  mode: "demo" | "that";
  /** Đọc với đúng quyền của người dùng (HTX nào chỉ thấy HTX đó). */
  read<R>(user: User, fn: (r: Reader) => Promise<R>): Promise<R>;
  /** Đọc toàn quyền, cho phép tính chung (ví dụ số kg còn lại của cả chợ). Nơi gọi phải tự lọc trước khi trả ra màn hình. */
  system<R>(fn: (r: Reader) => Promise<R>): Promise<R>;
  /** Đọc và ghi toàn quyền, dành cho luật nghiệp vụ. Nơi gọi phải kiểm tra quyền trước.
   *  Các lần ghi xếp hàng lần lượt; lỗi giữa chừng thì hoàn lại tất cả. */
  write<R>(fn: (w: Writer) => Promise<R>): Promise<R>;
  now(): Promise<Date>;
}
export type { Where };
