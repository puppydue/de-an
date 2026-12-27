/** PostgreSQL chạy ngay trong ứng dụng (PGlite), dữ liệu nằm trong một thư mục trên máy. Không cần cài hay đăng ký gì. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PARSERS, SqlDatabase, type Driver } from "./postgres";

const NHIP = 5000, COI_NHU_TAT = 20000;
/**
 * Hai chương trình cùng mở một thư mục sẽ làm hỏng dữ liệu, nên giữ một tệp khóa ghi "số hiệu chương trình, tên máy".
 * Cùng một máy: hỏi thẳng số hiệu đó còn chạy không. Khác máy (mỗi hộp Docker là một máy, số hiệu nào cũng là 1): nhìn giờ sửa tệp, vì chương trình đang mở cứ 5 giây lại chạm vào tệp một lần.
 */
async function claim(dir: string) {
  const file = path.join(dir, "..", `${path.basename(dir)}.dang-mo`), may = os.hostname(), mine = `${process.pid} ${may}`;
  fs.mkdirSync(dir, { recursive: true });
  const read = () => { try { return fs.readFileSync(file, "utf8").trim(); } catch { return ""; } };
  const busy = () => {
    const [so, noi = may] = read().split(" "), pid = Number(so);
    if (!pid || (pid === process.pid && noi === may)) return 0;
    if (noi !== may) { try { return Date.now() - fs.statSync(file).mtimeMs < COI_NHU_TAT ? pid : 0; } catch { return 0; } }
    try { process.kill(pid, 0); return pid; } catch (e) { return (e as NodeJS.ErrnoException).code === "EPERM" ? pid : 0; }
  };
  // Máy khác vừa tắt ngang thì tệp còn mới: đợi thêm một chút rồi mới kết luận.
  const khac = () => { const n = read().split(" ")[1]; return !!n && n !== may; };
  for (const het = Date.now() + COI_NHU_TAT + 2000; busy() && khac() && Date.now() < het;) await new Promise((r) => setTimeout(r, 500));
  const pid = busy();
  if (pid) throw new Error(`Dữ liệu đang được một chương trình khác mở (số hiệu ${pid}). Hãy tắt web trước, rồi chạy lại. Nếu chắc chắn không có gì đang chạy, xóa tệp ${file}.`);
  fs.writeFileSync(file, mine);
  const nhip = setInterval(() => { try { if (read() === mine) fs.utimesSync(file, new Date(), new Date()); } catch { /* lần sau chạm lại */ } }, NHIP); nhip.unref();
  return () => { clearInterval(nhip); try { if (read() === mine) fs.unlinkSync(file); } catch { /* đã xóa rồi */ } };
}

export class EmbeddedDatabase extends SqlDatabase {
  /** `dir` = null: chỉ giữ trong bộ nhớ, dùng khi kiểm thử. */
  constructor(dir: string | null) {
    let opened: Promise<PGlite> | null = null, release = () => {};
    const open = () => (opened ??= (async () => { if (dir) release = await claim(dir); return PGlite.create({ ...(dir ? { dataDir: dir } : {}), parsers: PARSERS as never }); })().catch((e) => { opened = null; throw e; }));
    const driver: Driver = {
      async tx(fn) {
        return (await open()).transaction((t) => fn({
          async query(sql, params) { const x = await t.query(sql, params); return { rows: x.rows as never[], count: x.affectedRows ?? 0 }; },
          async exec(sql) { await t.exec(sql); },
        })) as never;
      },
      async end() { if (opened) await (await opened).close(); opened = null; release(); },
    };
    super(driver);
  }
}
