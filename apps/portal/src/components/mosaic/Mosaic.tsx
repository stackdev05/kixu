import type { LayoutItem } from "@/lib/mosaic/types";

import { MosaicItem } from "./MosaicItem";
import { NavPillSpacer } from "./NavPillSpacer";

type Props = {
  items: LayoutItem[];
  showHeaderSpacer?: boolean;
  className?: string;
};

export function Mosaic({ items, showHeaderSpacer = true, className }: Props) {
  return (
    <div className={className ? `kixu-grid ${className}` : "kixu-grid"}>
      {showHeaderSpacer && <NavPillSpacer />}
      {items.map((item) => (
        <MosaicItem key={item.id} item={item} />
      ))}
    </div>
  );
}
