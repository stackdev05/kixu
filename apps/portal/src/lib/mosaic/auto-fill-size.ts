import type { TileSize } from "./types";

export function autoFillSize(position: number): TileSize {
  if (position < 19) return "sm";
  const offset = position - 19;
  if (offset % 19 === 0) return "lg";
  if (offset % 19 === 10) return "md";
  return "sm";
}
