import { useState } from "react";

import { useCategoryOptions } from "@/features/categories/hooks";

import { useMappingsSummary } from "../hooks";
import type { MappingRow } from "../types";
import { CategoriesPane, type ExplorerSelection } from "./CategoriesPane";
import { OverrideMappingDialog } from "./OverrideMappingDialog";
import { TagsPane } from "./TagsPane";

interface Props {
  isRunning: boolean;
}

export function MappingExplorer({ isRunning }: Props) {
  const categoriesQ = useCategoryOptions();
  const summaryQ = useMappingsSummary(isRunning);
  const [selection, setSelection] = useState<ExplorerSelection>({ type: "all" });
  const [overrideTag, setOverrideTag] = useState<MappingRow | null>(null);

  return (
    <>
      <div className="grid h-[600px] grid-cols-1 overflow-hidden rounded-lg border bg-card md:grid-cols-[280px_1fr]">
        <div className="min-h-0 border-b md:border-b-0 md:border-r">
          <CategoriesPane
            categories={categoriesQ.data ?? []}
            summary={summaryQ.data}
            loading={categoriesQ.isLoading}
            selected={selection}
            onSelect={setSelection}
          />
        </div>
        <div className="min-h-0">
          <TagsPane selection={selection} isRunning={isRunning} onTagClick={setOverrideTag} />
        </div>
      </div>

      <OverrideMappingDialog
        tag={overrideTag}
        categories={categoriesQ.data ?? []}
        onOpenChange={(open) => {
          if (!open) setOverrideTag(null);
        }}
      />
    </>
  );
}
