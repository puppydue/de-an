/** Sau khi thử tải (đã tắt web): mở kho dữ liệu, đếm lại, in JSON. */
import { openReal } from "@/data/open";
import { doiSoat } from "./doi-soat";
const db = openReal(); doiSoat(db).then((x) => console.log(JSON.stringify(x))).catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => db.end());
