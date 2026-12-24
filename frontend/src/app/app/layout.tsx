import type { ReactNode } from "react";
import { WorkspaceLayout } from "../../components/WorkspaceLayout";

export default function AppLayout({ children }: { children: ReactNode }) {
  return <WorkspaceLayout>{children}</WorkspaceLayout>;
}
