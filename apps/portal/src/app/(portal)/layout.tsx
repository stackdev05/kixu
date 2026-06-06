import type { ReactNode } from "react";

import { PortalFooter } from "@/components/layout/PortalFooter";
import { PortalHeader } from "@/components/layout/PortalHeader";

export default function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PortalHeader />
      <main className="min-h-screen">{children}</main>
      <PortalFooter />
    </>
  );
}
