import type { Metadata } from "next";

import { DeveloperIndex } from "@/features/developers/DeveloperIndex";
import { getDevelopers } from "@/lib/api";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Developer Index - Kixu",
  description: "Browse every game developer on Kixu, A–Z.",
  openGraph: {
    title: "Developer Index - Kixu",
    description: "Browse every game developer on Kixu, A–Z.",
  },
};

export default async function Page() {
  const developers = await getDevelopers().catch(() => []);
  return <DeveloperIndex developers={developers} />;
}
