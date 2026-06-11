import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Category } from "@/features/categories/types";

import { useClearMapping, useOverrideMapping } from "../hooks";
import type { MappingRow } from "../types";

const NULL_VALUE = "__null__";

interface Props {
  tag: MappingRow | null;
  categories: Category[];
  onOpenChange: (open: boolean) => void;
}

export function OverrideMappingDialog({ tag, categories, onOpenChange }: Props) {
  const overrideM = useOverrideMapping();
  const clearM = useClearMapping();
  const [value, setValue] = useState<string>(NULL_VALUE);

  useEffect(() => {
    if (tag) setValue(tag.categoryId ?? NULL_VALUE);
  }, [tag]);

  if (!tag) return null;

  const sorted = [...categories].sort((a, b) => a.name.localeCompare(b.name));
  const busy = overrideM.isPending || clearM.isPending;

  const handleSave = () => {
    const categoryId = value === NULL_VALUE ? null : value;
    overrideM.mutate(
      { tagId: tag.tagId, categoryId },
      {
        onSuccess: () => {
          toast.success(`Mapping updated for "${tag.tagName}"`);
          onOpenChange(false);
        },
      },
    );
  };

  const handleReset = () => {
    clearM.mutate(tag.tagId, {
      onSuccess: () => {
        toast.success(`Reset "${tag.tagName}" to auto`);
        onOpenChange(false);
      },
    });
  };

  return (
    <Dialog open={tag !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Override mapping for &ldquo;{tag.tagName}&rdquo;</DialogTitle>
          <DialogDescription>
            <span className="font-mono text-xs">{tag.tagSlug}</span>
            {" · "}
            {tag.categoryId
              ? `Currently mapped to ${tag.categoryName}`
              : tag.updatedAt
                ? "Currently mapped to no category"
                : "Not yet mapped"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="override-category">Map to category</Label>
            <Select value={value} onValueChange={setValue}>
              <SelectTrigger id="override-category">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NULL_VALUE}>Don&apos;t map (null)</SelectItem>
                {sorted.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {!tag.isManualOverride && tag.categoryId && (
            <p className="text-xs text-muted-foreground">
              AI mapped this to &ldquo;{tag.categoryName}&rdquo;. Setting an override here will prevent
              re-generation from changing it.
            </p>
          )}
          {tag.isManualOverride && (
            <p className="text-xs text-muted-foreground">
              This is a manual override. Reset to auto to let the next generation re-evaluate it.
            </p>
          )}
        </div>

        <DialogFooter className="sm:justify-between">
          {tag.isManualOverride ? (
            <Button type="button" variant="ghost" disabled={busy} onClick={handleReset}>
              Reset to auto
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={busy} onClick={handleSave}>
              {overrideM.isPending ? "Saving…" : "Save"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
