import type { ReactNode } from "react";

import { PortalFooter } from "@/components/layout/PortalFooter";

export default function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <main className="min-h-screen">{children}</main>
      <PortalFooter />
    </>
  );
}
