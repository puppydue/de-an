/** Mở cơ sở dữ liệu thật. Dùng chung cho web và các lệnh chạy tay. */
import path from "node:path";
import { EmbeddedDatabase } from "./embedded";
import { PostgresDatabase, type SqlDatabase } from "./postgres";

/** Thư mục chứa dữ liệu, bản sao lưu trên máy. Đổi bằng THU_MUC_DU_LIEU. */
export const dataDir = () => process.env.THU_MUC_DU_LIEU?.trim() || path.join(/* turbopackIgnore: true */ process.cwd(), ".data");
/** Có DATABASE_URL thì nối PostgreSQL đó (Supabase…), không thì dùng PostgreSQL chạy sẵn trong ứng dụng. */
export const openReal = (): SqlDatabase => { const url = process.env.DATABASE_URL?.trim(); return url ? new PostgresDatabase(url) : new EmbeddedDatabase(path.join(dataDir(), "csdl")); };
