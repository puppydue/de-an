import { getDb } from "@/data";
import { requireUser } from "@/services/session";
import { ContactForm, ContactList } from "@/ui/contacts";
import { Title } from "@/ui/shell";
export const metadata = { title: "Danh bạ" };
export default async function Page() { const u = await requireUser("farmer"), list = await getDb().read(u, (r) => r.list("contacts")); return <><Title note="Dùng chung trong HTX của bạn.">Danh bạ</Title><ContactList list={list} /><ContactForm /></>; }
