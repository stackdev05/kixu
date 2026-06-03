import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError } from "@/lib/api";
import { slugify } from "@/lib/slug";

import type { MergeResult, MergeTarget } from "../categories/types";

export interface MergeItem {
  id: string;
  name: string;
  slug: string;
  gamesCount: number;
}

interface Props {
  open: boolean;
  type: "category" | "tag";
  selectedItems: MergeItem[];
  allItems: MergeItem[];
  onClose: () => void;
  onClearSelection: () => void;
  onMutate: (args: { sourceIds: string[]; target: MergeTarget }) => Promise<MergeResult>;
  isPending: boolean;
}

type Tab = "existing" | "new";

export function MergeDialog({
  open, type, selectedItems, allItems, onClose, onClearSelection, onMutate, isPending,
}: Props) {
  const noun = type === "category" ? "category" : "tag";
  const nounPlural = type === "category" ? "categories" : "tags";
  const count = selectedItems.length;

  const defaultTargetId = [...selectedItems].sort((a, b) => b.gamesCount - a.gamesCount)[0]?.id ?? "";

  const [tab, setTab] = useState<Tab>("existing");
  const [existingId, setExistingId] = useState(defaultTargetId);
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugManual, setSlugManual] = useState(false);
  const [slugError, setSlugError] = useState<string | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTab("existing");
      setExistingId(defaultTargetId);
      setNewName(""); setNewSlug(""); setSlugManual(false);
      setSlugError(null); setInlineError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!slugManual) setNewSlug(slugify(newName));
  }, [newName, slugManual]);

  async function handleSubmit() {
    setSlugError(null); setInlineError(null);
    const sourceIds = selectedItems.map((i) => i.id);
    const target: MergeTarget =
      tab === "existing"
        ? { mode: "existing", id: existingId }
        : { mode: "new", name: newName.trim(), slug: newSlug.trim() };

    try {
      const result = await onMutate({ sourceIds, target });
      const msg = `${count} ${nounPlural} merged into "${result.target.name}".${result.gamesAffected > 0 ? ` ${result.gamesAffected} games updated.` : ""}`;
      toast.success(msg);
      onClearSelection();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        const body = err.body as { code?: string; message?: string } | null;
        if (body?.code === "SLUG_COLLISION") {
          setSlugError(body.message ?? "Slug already in use.");
        } else {
          setInlineError(err.message);
        }
      } else {
        setInlineError(err instanceof Error ? err.message : "Merge failed.");
      }
    }
  }

  const canSubmit = tab === "existing"
    ? !!existingId
    : newName.trim().length > 0 && newSlug.trim().length > 0;

  const targetName = tab === "existing"
    ? (allItems.find((i) => i.id === existingId)?.name ?? "")
    : newName.trim();

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Merge {count} {count === 1 ? noun : nounPlural}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="max-h-32 overflow-y-auto rounded-md border bg-muted/30 p-2 text-sm space-y-1">
            {selectedItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-2">
                <span className="font-medium">{item.name}</span>
                <span className="text-xs text-muted-foreground">{item.gamesCount} games</span>
              </div>
            ))}
          </div>

          <div className="flex overflow-hidden rounded-md border text-sm">
            {(["existing", "new"] as Tab[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`flex-1 py-2 font-medium transition-colors ${tab === t ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {t === "existing" ? "Merge into existing" : "Create new"}
              </button>
            ))}
          </div>

          {tab === "existing" ? (
            <div className="space-y-2">
              <Label>Target {noun}</Label>
              <Select value={existingId} onValueChange={setExistingId}>
                <SelectTrigger>
                  <SelectValue placeholder={`Select ${noun}…`} />
                </SelectTrigger>
                <SelectContent>
                  {allItems.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}{selectedItems.some((s) => s.id === item.id) ? " ★" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {targetName && (
                <p className="text-xs text-muted-foreground">
                  All games will be moved to <strong>{targetName}</strong>. The other {count - 1} {nounPlural} will be deleted.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={`New ${noun} name`} />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label>Slug</Label>
                  {!slugManual && (
                    <button type="button" onClick={() => setSlugManual(true)} className="text-xs text-primary underline-offset-2 hover:underline">
                      Edit slug
                    </button>
                  )}
                </div>
                <Input
                  value={newSlug}
                  readOnly={!slugManual}
                  onChange={(e) => { setSlugManual(true); setNewSlug(e.target.value); }}
                  placeholder="auto-generated"
                />
                {slugError && <p className="text-xs text-destructive">{slugError}</p>}
              </div>
              {targetName && (
                <p className="text-xs text-muted-foreground">
                  A new {noun} <strong>{targetName}</strong> will be created. All {count} selected {nounPlural} will be deleted.
                </p>
              )}
            </div>
          )}

          {inlineError && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{inlineError}</p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isPending}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!canSubmit || isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Merge {count} {count === 1 ? noun : nounPlural}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
