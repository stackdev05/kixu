import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";

interface Props {
  total: number;
  page: number;
  limit: number;
  onPageChange: (page: number) => void;
}

const numberFmt = new Intl.NumberFormat("en-US");

export function GamesPagination({ total, page, limit, onPageChange }: Props) {
  if (total === 0) return null;

  const pageCount = Math.max(1, Math.ceil(total / limit));
  const from = (page - 1) * limit + 1;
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
      </div>
    </div>
  );
}
