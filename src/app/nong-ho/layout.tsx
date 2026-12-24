import type { ReactNode } from "react";
import { requireUser } from "@/services/session";
import { Outbox } from "@/ui/outbox";
import { Shell } from "@/ui/shell";
export default async function Layout({ children }: { children: ReactNode }) { const u = await requireUser("farmer"); return <Shell user={u}><Outbox user={u.id} />{children}</Shell>; }
