import { Button } from "@/components/ui/button";

export const COLUMN_OPTIONS = [3, 4, 6, 7, 9, 11, 12, 14, 17];

interface Props {
  columns: number;
  onColumnsChange: (columns: number) => void;
}

export function ViewportSimulator({ columns, onColumnsChange }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-sm text-muted-foreground">View at:</span>
      {COLUMN_OPTIONS.map((cols) => (
        <Button
          key={cols}
          variant={cols === columns ? "default" : "outline"}
          size="sm"
          className="h-8 w-9 p-0"
          onClick={() => onColumnsChange(cols)}
        >
          {cols}
        </Button>
      ))}
    </div>
  );
}

export function defaultColumnsForViewport(width: number): number {
  if (width >= 1871) return 17;
  if (width >= 1541) return 14;
  if (width >= 1321) return 12;
  if (width >= 1211) return 11;
  if (width >= 991) return 9;
  if (width >= 771) return 7;
  if (width >= 691) return 6;
  if (width >= 440) return 4;
  return 3;
}
