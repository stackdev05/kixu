import type { LayoutItem } from "@/lib/mosaic/types";

import { CategoryTile } from "./CategoryTile";
import { GameTile } from "./GameTile";
import { NavPillSpacer } from "./NavPillSpacer";

type Props = {
  items: LayoutItem[];
  showHeaderSpacer?: boolean;
};

export function Mosaic({ items, showHeaderSpacer = true }: Props) {
  return (
    <div className="kixu-grid">
      {showHeaderSpacer && <NavPillSpacer />}
      {items.map(renderItem)}
    </div>
  );
}

function renderItem(item: LayoutItem) {
  if (item.content.type === "category") {
    return <CategoryTile key={item.id} content={item.content} size={item.size} />;
  }
  return <GameTile key={item.id} content={item.content} size={item.size} />;
}
