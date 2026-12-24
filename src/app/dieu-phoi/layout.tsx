import type { ReactNode } from "react";
import { requireUser } from "@/services/session";
import { Shell } from "@/ui/shell";
export default async function Layout({ children }: { children: ReactNode }) { return <Shell user={await requireUser("coordinator")}>{children}</Shell>; }
