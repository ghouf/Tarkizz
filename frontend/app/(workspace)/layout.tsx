import type { ReactNode } from "react";
import { Shell } from "@/components/shell";
import { getTeacher } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <Shell teacher={await getTeacher()}>{children}</Shell>;
}
