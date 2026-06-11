import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PageSizeSelect } from "@/components/PageSizeSelect";

interface Props {
  total: number;
  page: number;
  limit: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

const numberFmt = new Intl.NumberFormat("en-US");

export function Pagination({ total, page, limit, onPageChange, onPageSizeChange }: Props) {
  if (total === 0) {
    if (!onPageSizeChange) return null;
    return (
      <div className="flex items-center justify-end text-sm text-muted-foreground">
        <PageSizeSelect value={limit} onChange={onPageSizeChange} />
      </div>
    );
  }

  const pageCount = Math.max(1, Math.ceil(total / limit));
  const from = Math.min((page - 1) * limit + 1, total);
  const to = Math.min(page * limit, total);

  return (
    <div className="flex items-center justify-between text-sm text-muted-foreground">
      <div>
        Showing <span className="text-foreground">{numberFmt.format(from)}</span>–
        <span className="text-foreground">{numberFmt.format(to)}</span> of{" "}
        <span className="text-foreground">{numberFmt.format(total)}</span>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>
        <span className="px-2 text-foreground tabular-nums">
          Page {page} / {pageCount}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
        {onPageSizeChange && (
          <PageSizeSelect value={limit} onChange={onPageSizeChange} />
        )}
      </div>
    </div>
  );
}
