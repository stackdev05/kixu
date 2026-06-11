import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Toaster } from "sonner";

import "@/app/globals.css";
import { AuthProvider } from "@/auth/AuthProvider";
import { nunito } from "@/lib/fonts";

import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "Kixu",
  description: "Kixu — play free games instantly",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={nunito.variable}>
      <body className="bg-background text-foreground">
        <Providers>
          <AuthProvider>{children}</AuthProvider>
        </Providers>
        <Toaster theme="dark" position="bottom-right" />
      </body>
    </html>
  );
}
