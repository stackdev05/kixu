import type { TileSize } from "./types";

export function autoFillSize(position: number): TileSize {
  if (position < 35) return "sm";
  const offset = position - 35;
  if (offset % 25 === 0) return "lg";
  if (offset % 25 === 12) return "md";
  return "sm";
}
