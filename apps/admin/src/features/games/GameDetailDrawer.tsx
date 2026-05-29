import { format } from "date-fns";
import { Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { GameThumbnail } from "@/components/GameThumbnail";
import { ErrorState } from "@/components/state/ErrorState";
import { cn } from "@/lib/utils";

import { useGameDetail } from "./hooks";
import {
  PROVIDER_LABEL,
  STATUS_LABEL,
  type GameDetail,
  type GameProvider,
  type GameStatus,
} from "./types";

const STATUS_VARIANT: Record<GameStatus, "default" | "secondary" | "destructive"> = {
  draft: "secondary",
  published: "default",
  rejected: "destructive",
};

const numberFmt = new Intl.NumberFormat("en-US");

interface Props {
  gameId: string | null;
  onOpenChange: (open: boolean) => void;
}

export function GameDetailDrawer({ gameId, onOpenChange }: Props) {
  const query = useGameDetail(gameId);

  return (
    <Sheet open={gameId !== null} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-hidden sm:max-w-xl">
        <SheetHeader>
          <SheetTitle className="pr-8">
            {query.data ? query.data.title : "Game details"}
          </SheetTitle>
          {query.data && (
            <div className="flex items-center gap-2">
              <StatusBadge status={query.data.status} />
              <Badge variant="outline" className="font-normal">
                {PROVIDER_LABEL[query.data.provider as GameProvider] ?? query.data.provider}
              </Badge>
            </div>
          )}
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {query.isLoading ? (
            <DetailSkeleton />
          ) : query.isError ? (
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          ) : query.data ? (
            <GameDetailBody game={query.data} />
          ) : null}
        </div>

        <SheetFooter>
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0}>
                <Button variant="outline" disabled>
                  View full details
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>Coming in KIX-P2-05</TooltipContent>
          </Tooltip>
          <Button onClick={() => onOpenChange(false)}>Close</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function GameDetailBody({ game }: { game: GameDetail }) {
  return (
    <div className="space-y-6">
      <section className="flex items-start gap-4">
        <GameThumbnail src={game.thumbnailUrl} title={game.title} size="md" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="text-lg font-semibold leading-tight">{game.title}</div>
          <code className="block truncate text-xs text-muted-foreground">{game.slug}</code>
        </div>
      </section>

      {game.description && (
        <Section title="Description">
          <p className="whitespace-pre-wrap text-sm text-muted-foreground">
            {game.description}
          </p>
        </Section>
      )}

      <Section title="Embed">
        <FieldGrid>
          <Field label="URL">
            <CopyableUrl url={game.embedUrl} />
          </Field>
          <Field label="Type">{game.embedType}</Field>
          <Field label="Dimensions">
            {game.width && game.height ? `${game.width} × ${game.height}` : "—"}
          </Field>
          <Field label="Orientation">{game.orientation ?? "—"}</Field>
          <Field label="Desktop">{game.desktopCompatible ? "Yes" : "No"}</Field>
          <Field label="Mobile">{game.mobileCompatible ? "Yes" : "No"}</Field>
        </FieldGrid>
      </Section>

      <Section title="Categories">
        <PillList items={game.categories} variant="secondary" />
      </Section>

      <Section title="Tags">
        <PillList items={game.tags} variant="outline" />
      </Section>

      <Section title="Stats">
        <FieldGrid>
          <Field label="Plays">{numberFmt.format(game.playCount)}</Field>
          <Field label="Quality">
            {game.qualityScore !== null ? game.qualityScore.toFixed(2) : "—"}
          </Field>
          <Field label="Reviewed at">{formatDate(game.reviewedAt)}</Field>
          <Field label="Reviewed by">{game.reviewedBy ?? "—"}</Field>
        </FieldGrid>
      </Section>

      <Section title="Provider">
        <FieldGrid>
          <Field label="Provider">
            {PROVIDER_LABEL[game.provider as GameProvider] ?? game.provider}
          </Field>
          <Field label="Game ID">{game.providerGameId ?? "—"}</Field>
          <Field label="Namespace">{game.providerNamespace ?? "—"}</Field>
          <Field label="Source URL">
            {game.sourceUrl ? <ExternalUrl url={game.sourceUrl} /> : "—"}
          </Field>
          <Field label="Provider published">{formatDate(game.providerPublishedAt)}</Field>
          <Field label="Provider updated">{formatDate(game.providerUpdatedAt)}</Field>
        </FieldGrid>
      </Section>

      <section>
        <details className="group rounded-md border bg-muted/30">
          <summary className="cursor-pointer list-none px-4 py-2 text-sm font-medium text-foreground">
            Provider payload
            <span className="ml-2 text-xs text-muted-foreground group-open:hidden">
              (click to expand)
            </span>
          </summary>
          <pre className="max-h-80 overflow-auto border-t bg-background px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            {game.providerPayload
              ? JSON.stringify(game.providerPayload, null, 2)
              : "null"}
          </pre>
        </details>
      </section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      {children}
    </section>
  );
}

function FieldGrid({ children }: { children: React.ReactNode }) {
  return <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">{children}</dl>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="truncate text-foreground">{children}</dd>
    </div>
  );
}

function PillList({
  items,
  variant,
}: {
  items: { id: string; name: string }[];
  variant: "secondary" | "outline";
}) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">None</p>;
  }
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((item) => (
        <Badge key={item.id} variant={variant} className="font-normal">
          {item.name}
        </Badge>
      ))}
    </div>
  );
}

function CopyableUrl({ url }: { url: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Failed to copy");
    }
  };
  return (
    <div className="flex items-center gap-1">
      <code className={cn("flex-1 truncate text-xs text-muted-foreground")} title={url}>
        {url}
      </code>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        onClick={copy}
        aria-label="Copy URL"
      >
        <Copy className="h-3 w-3" />
      </Button>
    </div>
  );
}

function ExternalUrl({ url }: { url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 truncate text-primary hover:underline"
    >
      <span className="truncate">{url}</span>
      <ExternalLink className="h-3 w-3 shrink-0" />
    </a>
  );
}

function StatusBadge({ status }: { status: string }) {
  const key = status as GameStatus;
  const variant = STATUS_VARIANT[key] ?? "outline";
  const label = STATUS_LABEL[key] ?? status;
  return <Badge variant={variant}>{label}</Badge>;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return format(new Date(iso), "PPp");
  } catch {
    return "—";
  }
}

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <Skeleton className="h-20 w-20 rounded-md" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
    </div>
  );
}
