import { getDb } from "@/data";
import { getBulletin } from "@/services/bulletin";
import { requireUser } from "@/services/session";
import { BanTin } from "@/ui/ban-tin";
export const metadata = { title: "Bản tin nhà nông" };
export default async function Page() { return <BanTin b={await getBulletin(getDb(), await requireUser("coordinator"))} base="/dieu-phoi" sheet admin />; }
