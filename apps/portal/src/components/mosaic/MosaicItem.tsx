import type { LayoutItem } from "@/lib/mosaic/types";

import { CategoryTile } from "./CategoryTile";
import { GameTile } from "./GameTile";

export function MosaicItem({ item }: { item: LayoutItem }) {
  if (item.content.type === "category") {
    return <CategoryTile content={item.content} size={item.size} />;
  }
  return <GameTile content={item.content} size={item.size} />;
}
