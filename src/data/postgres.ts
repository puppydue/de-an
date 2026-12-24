import { Pool, types, type PoolClient } from "pg";
import { JSON_COLUMNS, type TableName, type User } from "./types";
import type { Database, Reader, Writer } from "./db";

types.setTypeParser(1082, (v) => v); // date: giữ nguyên chuỗi YYYY-MM-DD
types.setTypeParser(1700, Number); // numeric
types.setTypeParser(20, Number); // bigint
types.setTypeParser(1184, (v) => new Date(v).toISOString()); // timestamptz

const IDENT = /^[a-z_0-9]+$/;
const ident = (s: string) => { if (!IDENT.test(s)) throw new Error("Tên cột không hợp lệ"); return `"${s}"`; };
const HIDDEN_ROUND = "id, name, open_at, lock_at, harvest_on, deliver_on, status, locked_at, null::jsonb as match_input";

/** Bản Supabase: nối thẳng PostgreSQL để có giao dịch trọn gói. */
export class PostgresDatabase implements Database {
  mode = "supabase" as const;
  private pool: Pool;
  constructor(connectionString: string) {
    const local = /@(localhost|127\.0\.0\.1)|host=\//.test(connectionString);
    // Chứng chỉ của Supabase phải khai trong DATABASE_CA; không có thì từ chối nối, không nối kiểu "tin bừa".
    const ca = process.env.DATABASE_CA?.replace(/\\n/g, "\n");
    this.pool = new Pool({ connectionString, max: 5, ssl: local ? undefined : ca ? { ca } : true });
  }
  async now() { return new Date(); }
  async end() { await this.pool.end(); }

  private async tx<R>(before: (c: PoolClient) => Promise<unknown>, fn: (c: PoolClient) => Promise<R>): Promise<R> {
    const c = await this.pool.connect();
    try {
      await c.query("begin");
      await before(c);
      const r = await fn(c);
      await c.query("commit");
      return r;
    } catch (e) {
      await c.query("rollback").catch(() => undefined);
      throw e;
    } finally { c.release(); }
  }
  read<R>(user: User, fn: (r: Reader) => Promise<R>) {
    if (!user.auth_user_id) throw new Error("Tài khoản chưa được nối");
    // Đóng vai người dùng để luật phân quyền (RLS) của PostgreSQL có hiệu lực.
    return this.tx(
      async (c) => {
        await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: user.auth_user_id, role: "authenticated" })]);
        await c.query("set local role authenticated");
      },
      (c) => fn(reader(c, true)));
  }
  system<R>(fn: (r: Reader) => Promise<R>) { return this.tx((c) => c.query("set transaction isolation level repeatable read, read only"), (c) => fn(reader(c, false))); }
  write<R>(fn: (w: Writer) => Promise<R>) {
    // Khóa chung: các lần ghi xếp hàng, nên hai người đặt cùng lúc không thể cùng lấy một kg.
    return this.tx((c) => c.query("select pg_advisory_xact_lock(20260301)"), (c) => fn(writer(c)));
  }
}

function reader(c: PoolClient, restricted: boolean): Reader {
  return {
    async list(table, where) {
      const params: unknown[] = [];
      const conds = Object.entries(where ?? {}).map(([k, v]) => {
        if (v === null) return `${ident(k)} is null`;
        params.push(v);
        return Array.isArray(v) ? `${ident(k)} = any($${params.length})` : `${ident(k)} = $${params.length}`;
      });
      const cols = restricted && table === "sale_rounds" ? HIDDEN_ROUND : "*";
      const order = ["weather_daily", "cooperatives", "crops", "dishes", "farmers", "plots", "households", "users", "dish_ingredients", "preorder_items"].includes(table) ? "id"
        : table === "sale_rounds" ? "open_at, id" : table === "audit_logs" ? "at, id" : "created_at, id";
      const { rows } = await c.query(`select ${cols} from public.${ident(table)} ${conds.length ? "where " + conds.join(" and ") : ""} order by ${table === "contacts" ? "id" : order}`, params);
      return rows;
    },
    async get(table, id) { return (await this.list(table, { id } as never))[0] ?? null; },
  };
}
const pack = (table: TableName, col: string, v: unknown) => (JSON_COLUMNS.has(`${table}.${col}`) && v !== null ? JSON.stringify(v) : v);

function writer(c: PoolClient): Writer {
  return {
    ...reader(c, false),
    async insert(table, rows) {
      const list = Array.isArray(rows) ? rows : [rows];
      for (let i = 0; i < list.length; i += 200) {
        const part = list.slice(i, i + 200);
        const cols = Object.keys(part[0]);
        const params: unknown[] = [];
        const values = part.map((r) => `(${cols.map((k) => { params.push(pack(table, k, (r as unknown as Record<string, unknown>)[k])); return `$${params.length}`; }).join(",")})`);
        await c.query(`insert into public.${ident(table)} (${cols.map(ident).join(",")}) values ${values.join(",")}`, params);
      }
    },
    async update(table, id, patch) {
      const cols = Object.entries(patch).filter(([, v]) => v !== undefined);
      if (!cols.length) return;
      const r = await c.query(`update public.${ident(table)} set ${cols.map(([k], i) => `${ident(k)} = $${i + 2}`).join(", ")} where id = $1`, [id, ...cols.map(([k, v]) => pack(table, k, v))]);
      if (r.rowCount !== 1) throw new Error(`Không thấy ${table} ${id}`);
    },
  };
}
