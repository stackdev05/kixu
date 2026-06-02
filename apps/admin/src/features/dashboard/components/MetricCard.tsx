import { Link } from "react-router-dom";

import { Card } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Props {
  label: string;
  value: number;
  tone?: "default" | "warning";
  href: string;
}

export function MetricCard({ label, value, tone = "default", href }: Props) {
  const warning = tone === "warning" && value > 0;

  return (
    <Link to={href} className="block">
      <Card className="p-6 transition-colors hover:border-primary">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <p
          className={cn(
            "mt-2 text-4xl font-semibold tabular-nums tracking-tight",
            warning && "text-amber-600 dark:text-amber-400",
          )}
        >
          {formatNumber(value)}
        </p>
      </Card>
    </Link>
  );
}
