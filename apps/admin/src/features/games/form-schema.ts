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
  instructions: z.string().max(5000, "Max 5000 characters").optional(),
  developer: z.string().max(200, "Max 200 characters").optional(),
  thumbnailUrl: optionalUrl,
  embedUrl: z.string().url("Must be a valid URL").min(1, "Embed URL is required"),
  width: optionalPositiveInt,
  height: optionalPositiveInt,
  orientation: z.enum(["landscape", "portrait", "both", ""]).optional(),
  iosCompatible: z.boolean(),
  androidCompatible: z.boolean(),
  desktopCompatible: z.boolean(),
  categoryIds: z.array(z.string().uuid()),
  tagIds: z.array(z.string().uuid()),
});

export interface GameFormValues {
  title: string;
  slug: string;
  description?: string;
  instructions?: string;
  developer?: string;
  thumbnailUrl?: string;
  embedUrl: string;
  width?: string | number;
  height?: string | number;
  orientation?: "landscape" | "portrait" | "both" | "";
  iosCompatible: boolean;
  androidCompatible: boolean;
  desktopCompatible: boolean;
  categoryIds: string[];
  tagIds: string[];
}

export type GameFormOutput = z.output<typeof gameFormSchema>;

export function toMobilePlatforms(ios: boolean, android: boolean): ("ios" | "android")[] {
  const platforms: ("ios" | "android")[] = [];
  if (ios) platforms.push("ios");
  if (android) platforms.push("android");
  return platforms;
}

export function emptyFormValues(): GameFormValues {
  return {
    title: "",
    slug: "",
    description: "",
    instructions: "",
    developer: "",
    thumbnailUrl: "",
    embedUrl: "",
    width: "",
    height: "",
    orientation: "",
    iosCompatible: true,
    androidCompatible: true,
    desktopCompatible: true,
    categoryIds: [],
    tagIds: [],
  };
}
