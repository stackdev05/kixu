import { useRef, useState } from "react";
import { Upload } from "lucide-react";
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

import { useImportCategories } from "./hooks";
import { parseCategoriesJson } from "./importExport";
import type { CategoryImportItem } from "./types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ImportCategoriesDialog({ open, onOpenChange }: Props) {
  const importM = useImportCategories();
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [items, setItems] = useState<CategoryImportItem[] | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  const reset = () => {
    setFileName(null);
    setItems(null);
    setParseError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleOpenChange = (next: boolean) => {
    if (!next && importM.isPending) return;
    if (!next) reset();
    onOpenChange(next);
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    setItems(null);
    setParseError(null);
    try {
      const parsed = parseCategoriesJson(await file.text());
      setItems(parsed);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : "Could not read file.");
    }
  };

  const handleImport = () => {
    if (!items) return;
    importM.mutate(items, {
      onSuccess: (result) => {
        const parts = [`${result.created} created`, `${result.skipped} skipped`];
        if (result.invalid > 0) parts.push(`${result.invalid} invalid`);
        toast.success(`Import complete — ${parts.join(", ")}`);
        reset();
        onOpenChange(false);
      },
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Import categories</DialogTitle>
          <DialogDescription>
            Upload a JSON file shaped like <code className="text-xs">[{"{ slug, name }"}]</code>. Existing slugs are
            skipped; only new categories are created.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <input
            ref={inputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />
          <Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>
            <Upload className="h-4 w-4" />
            {fileName ? "Choose a different file" : "Choose JSON file"}
          </Button>

          {fileName && (
            <div className="rounded-md border bg-muted/30 p-3 text-sm">
              <p className="font-medium">{fileName}</p>
              {parseError ? (
                <p className="mt-1 text-destructive">{parseError}</p>
              ) : items ? (
                <p className="mt-1 text-muted-foreground">
                  {items.length} {items.length === 1 ? "entry" : "entries"} found.
                </p>
              ) : null}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" disabled={importM.isPending} onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" disabled={!items || items.length === 0 || importM.isPending} onClick={handleImport}>
            {importM.isPending ? "Importing…" : "Import"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
