import type { ReactNode } from "react";

import { PortalFooter } from "@/components/layout/PortalFooter";
import { SearchDrawerProvider } from "@/components/layout/SearchDrawerProvider";
import { SearchDrawer } from "@/components/search/SearchDrawer";

export default function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <SearchDrawerProvider>
      <main className="min-h-screen">{children}</main>
      <PortalFooter />
      <SearchDrawer />
    </SearchDrawerProvider>
  );
}
