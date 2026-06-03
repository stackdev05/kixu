import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  PROVIDER_CLASS,
  PROVIDER_LABEL,
  STATUS_LABEL,
  STATUS_VARIANT,
  type ProviderName,
  type RunStatus,
} from "@/features/ingest/types";
import { formatNumber, relative } from "@/lib/format";

interface Props {
  provider: ProviderName;
  gameCount: number;
  lastRunAt: string | null;
  lastRunStatus: RunStatus | null;
  href: string;
}

export function ProviderCard({ provider, gameCount, lastRunAt, lastRunStatus, href }: Props) {
  return (
    <Link to={href} className="block">
      <Card className="space-y-4 p-6 transition-colors hover:border-primary">
        <Badge variant="outline" className={PROVIDER_CLASS[provider]}>
          {PROVIDER_LABEL[provider]}
        </Badge>

        <p className="text-4xl font-semibold tabular-nums tracking-tight">
          {formatNumber(gameCount)}
        </p>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>Last run</span>
          {lastRunAt === null ? (
            <span>Never run</span>
          ) : (
            <>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span>{relative(lastRunAt)}</span>
                </TooltipTrigger>
                <TooltipContent>{new Date(lastRunAt).toLocaleString()}</TooltipContent>
              </Tooltip>
              {lastRunStatus && (
                <Badge variant={STATUS_VARIANT[lastRunStatus]}>
                  {STATUS_LABEL[lastRunStatus]}
                </Badge>
              )}
            </>
          )}
        </div>
      </Card>
    </Link>
  );
}
