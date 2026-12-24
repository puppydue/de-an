/** PostgreSQL chạy ngay trong ứng dụng (PGlite), dữ liệu nằm trong một thư mục trên máy. Không cần cài hay đăng ký gì. */
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PARSERS, SqlDatabase, type Driver } from "./postgres";

/** Hai chương trình cùng mở một thư mục sẽ làm hỏng dữ liệu, nên giữ một tệp khóa ghi số hiệu chương trình. */
function claim(dir: string) {
  const file = path.join(dir, "..", `${path.basename(dir)}.dang-mo`);
  fs.mkdirSync(dir, { recursive: true });
  const pid = fs.existsSync(file) ? Number(fs.readFileSync(file, "utf8")) : 0;
  if (pid && pid !== process.pid) {
    let alive = true;
    try { process.kill(pid, 0); } catch (e) { alive = (e as NodeJS.ErrnoException).code === "EPERM"; }
    if (alive) throw new Error(`Dữ liệu đang được một chương trình khác mở (số hiệu ${pid}). Hãy tắt web trước, rồi chạy lại. Nếu chắc chắn không có gì đang chạy, xóa tệp ${file}.`);
  }
  fs.writeFileSync(file, String(process.pid));
  return () => { try { if (Number(fs.readFileSync(file, "utf8")) === process.pid) fs.unlinkSync(file); } catch { /* đã xóa rồi */ } };
}

export class EmbeddedDatabase extends SqlDatabase {
  /** `dir` = null: chỉ giữ trong bộ nhớ, dùng khi kiểm thử. */
  constructor(dir: string | null) {
    let opened: Promise<PGlite> | null = null, release = () => {};
    const open = () => (opened ??= (async () => { if (dir) release = claim(dir); return PGlite.create({ ...(dir ? { dataDir: dir } : {}), parsers: PARSERS as never }); })().catch((e) => { opened = null; throw e; }));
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
