import { z } from "zod";

import { SLUG_PATTERN } from "@/lib/slug";

const optionalUrl = z
  .string()
  .url("Must be a valid URL")
  .or(z.literal(""))
  .optional();

const optionalPositiveInt = z.preprocess((value) => {
  if (value === "" || value === null || value === undefined) return undefined;
  if (typeof value === "string") {
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
  }
  if (typeof value === "number" && !Number.isFinite(value)) return undefined;
  return value;
}, z.number().int().positive().max(10000).optional());

export const gameFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200, "Max 200 characters"),
  slug: z
    .string()
    .trim()
    .max(120, "Max 120 characters")
    .refine((v) => v === "" || SLUG_PATTERN.test(v), {
      message: "Must be lowercase kebab-case (a-z, 0-9, hyphens)",
    }),
  description: z.string().max(5000, "Max 5000 characters").optional(),
  thumbnailUrl: optionalUrl,
  bannerUrl: optionalUrl,
  iconUrl: optionalUrl,
  embedUrl: z.string().url("Must be a valid URL").min(1, "Embed URL is required"),
  embedType: z.enum(["iframe", "redirect"]),
  width: optionalPositiveInt,
  height: optionalPositiveInt,
  orientation: z.enum(["landscape", "portrait", "both", ""]).optional(),
  mobileCompatible: z.boolean(),
  desktopCompatible: z.boolean(),
  categoryIds: z.array(z.string().uuid()),
  tagIds: z.array(z.string().uuid()),
});

export interface GameFormValues {
  title: string;
  slug: string;
  description?: string;
  thumbnailUrl?: string;
  bannerUrl?: string;
  iconUrl?: string;
  embedUrl: string;
  embedType: "iframe" | "redirect";
  width?: string | number;
  height?: string | number;
  orientation?: "landscape" | "portrait" | "both" | "";
  mobileCompatible: boolean;
  desktopCompatible: boolean;
  categoryIds: string[];
  tagIds: string[];
}

export type GameFormOutput = z.output<typeof gameFormSchema>;

export function emptyFormValues(): GameFormValues {
  return {
    title: "",
    slug: "",
    description: "",
    thumbnailUrl: "",
    bannerUrl: "",
    iconUrl: "",
    embedUrl: "",
    embedType: "iframe",
    width: "",
    height: "",
    orientation: "",
    mobileCompatible: true,
    desktopCompatible: true,
    categoryIds: [],
    tagIds: [],
  };
}
