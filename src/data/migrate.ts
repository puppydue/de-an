/** Tự tạo và nâng cấp bảng: chạy lần lượt các tệp trong supabase/migrations, mỗi tệp đúng một lần. */
import fs from "node:fs";
import path from "node:path";
import type { Driver } from "./postgres";

/** Những thứ Supabase có sẵn mà PostgreSQL thường không có. Đã có thì bỏ qua. */
const NEN = `
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then begin create role anon nologin; exception when duplicate_object or unique_violation then null; end; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then begin create role authenticated nologin; exception when duplicate_object or unique_violation then null; end; end if;
  begin execute format('grant authenticated to %I', current_user); exception when others then null; end;
  if to_regprocedure('auth.uid()') is null then
    create schema if not exists auth;
    execute 'grant usage on schema auth to authenticated';
    execute 'create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting(''request.jwt.claims'', true)::json->>''sub'', '''')::uuid $f$';
  end if;
end $$;
create schema if not exists he_thong;
create table if not exists he_thong.da_chay (tep text primary key, luc timestamptz not null default now());
`;

export async function migrate(driver: Driver, dir = path.join(/* turbopackIgnore: true */ process.cwd(), "supabase", "migrations")) {
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  return driver.tx(async (c) => {
    await c.query("select pg_advisory_xact_lock(20260302)");
    await c.exec(NEN);
    const done = new Set(((await c.query("select tep from he_thong.da_chay")).rows as { tep: string }[]).map((r) => r.tep));
    // Cơ sở dữ liệu đã được tạo bảng bằng tay từ trước (dán tệp đầu vào Supabase).
    if (!done.size && ((await c.query("select to_regclass('public.users') is not null as co")).rows as { co: boolean }[])[0].co) { await c.query("insert into he_thong.da_chay (tep) values ($1)", [files[0]]); done.add(files[0]); }
    const ran: string[] = [];
    for (const f of files.filter((x) => !done.has(x))) {
      await c.exec(fs.readFileSync(path.join(dir, f), "utf8"));
      await c.query("insert into he_thong.da_chay (tep) values ($1)", [f]);
      ran.push(f);
    }
    if (ran.length) console.log(`[CSDL] đã chạy ${ran.length} tệp tạo bảng: ${ran.join(", ")}`);
    return ran;
  });
}
