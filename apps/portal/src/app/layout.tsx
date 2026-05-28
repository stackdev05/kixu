import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { AuthProvider } from "../auth/AuthProvider";

import { SiteHeader } from "./_components/SiteHeader";

export const metadata: Metadata = {
  title: "Kixu",
  description: "Kixu — online browser games",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0 }}>
        <AuthProvider>
          <SiteHeader />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
