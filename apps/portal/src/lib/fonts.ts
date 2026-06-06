import { Nunito } from "next/font/google";

// Weights: 800 hero/hover titles, 700 section/category headings,
// 600 nav/buttons/labels, 400-500 body text.
export const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});
