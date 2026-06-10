import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCategoryOptions } from "@/features/categories/hooks";

import type { LayoutCategoryRef } from "../types";

interface Props {
  value: LayoutCategoryRef | null;
  onChange: (category: LayoutCategoryRef) => void;
}

export function CategoryPicker({ value, onChange }: Props) {
  const { data: categories = [] } = useCategoryOptions();
  const sorted = [...categories].sort((a, b) => a.name.localeCompare(b.name));

  function handleChange(id: string) {
    const found = sorted.find((c) => c.id === id);
    if (found) {
      onChange({
        id: found.id,
        slug: found.slug,
        name: found.name,
        thumbnailUrl: found.thumbnailUrl,
      });
    }
  }

  return (
    <Select value={value?.id ?? ""} onValueChange={handleChange}>
      <SelectTrigger>
        <SelectValue placeholder="Select a category" />
      </SelectTrigger>
      <SelectContent>
        {sorted.map((category) => (
          <SelectItem key={category.id} value={category.id}>
            {category.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
