import { getDb } from "@/data";
import { exportMine } from "@/services/privacy";
import { currentUser } from "@/services/session";
export async function GET() {
  const u = await currentUser();
  if (u?.role !== "household") return new Response("Không có quyền", { status: 403 });
  return new Response(JSON.stringify(await exportMine(getDb(), u), null, 2), { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="du-lieu-cua-toi.json"', "Cache-Control": "no-store" } });
}
