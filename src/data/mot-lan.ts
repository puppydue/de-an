import { AsyncLocalStorage } from "node:async_hooks";
/** Mỗi lúc một việc chỉ được mở một phiên đọc hoặc ghi. Mở lồng nhau thì PGlite chỉ có một kết nối nên chờ chính mình mãi mãi.
 *  Báo lỗi ngay, ở cả bản xem thử, để lỗi lộ ra lúc kiểm thử chứ không treo web thật. */
const dangMo = new AsyncLocalStorage<true>();
export function motLan<R>(fn: () => Promise<R>): Promise<R> {
  if (dangMo.getStore()) return Promise.reject(new Error("Mở phiên dữ liệu lồng nhau: hãy dùng r hoặc w đang có."));
  return dangMo.run(true, fn);
}
