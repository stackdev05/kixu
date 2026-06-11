import { useState } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { Copy } from "lucide-react";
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
import { GameThumbnail } from "@/components/GameThumbnail";
import { ErrorState } from "@/components/state/ErrorState";
import { cn } from "@/lib/utils";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useGameDetail, useDeleteGame } from "./hooks";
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
  const deleteMutation = useDeleteGame();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  async function handleDelete() {
    if (!gameId) return;
    try {
      await deleteMutation.mutateAsync(gameId);
      toast.success("Game deleted");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete game");
    }
    setConfirmDeleteOpen(false);
  }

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

        <SheetFooter className="flex-row justify-between">
          {query.data && (
            <Button
              variant="destructive"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={() => setConfirmDeleteOpen(true)}
            >
              Delete
            </Button>
          )}
          <div className="flex gap-2">
            {query.data && (
              <Button asChild variant="outline">
                <Link to={`/games/${query.data.id}`} onClick={() => onOpenChange(false)}>
                  View full details
                </Link>
              </Button>
            )}
            <Button onClick={() => onOpenChange(false)}>Close</Button>
          </div>
        </SheetFooter>
      </SheetContent>
      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={(o) => { if (!o) setConfirmDeleteOpen(false); }}
        title={`Delete "${query.data?.title}"?`}
        description="This permanently removes the game and all its taxonomy links. This cannot be undone."
        confirmLabel="Delete"
        variant="destructive"
        loading={deleteMutation.isPending}
        onConfirm={handleDelete}
      />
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
          {game.developer && (
            <p className="text-xs text-muted-foreground">By {game.developer.name}</p>
          )}
          <p className="text-xs text-muted-foreground">
            {numberFmt.format(game.playCount)} plays
          </p>
        </div>
      </section>

      {game.description && (
        <Section title="Description">
          <p className="whitespace-pre-wrap text-sm text-muted-foreground">
            {game.description}
          </p>
        </Section>
      )}

      {game.instructions && (
        <Section title="How to play">
          <p className="whitespace-pre-wrap text-sm text-muted-foreground">
            {game.instructions}
          </p>
        </Section>
      )}

      <Section title="Embed">
        <FieldGrid>
          <Field label="URL" span="full">
            <CopyableUrl url={game.embedUrl} />
          </Field>
          <Field label="Dimensions">
            {game.width && game.height ? `${game.width} × ${game.height}` : "—"}
          </Field>
          <Field label="Orientation">{game.orientation ?? "—"}</Field>
          <Field label="Platforms">
            <PlatformBadges game={game} />
          </Field>
        </FieldGrid>
      </Section>

      {game.category && (
        <Section title="Category">
          <PillList items={[game.category]} variant="secondary" />
        </Section>
      )}

      <Section title="Tags">
        <PillList items={game.tags} variant="outline" />
      </Section>

      <Section title="Stats">
        <FieldGrid>
          <Field label="Reviewed at">{formatDate(game.reviewedAt)}</Field>
          <Field label="Reviewed by">{game.reviewedBy?.email || "—"}</Field>
          <Field label="Created">{formatDate(game.createdAt)}</Field>
          <Field label="Updated">{formatDate(game.updatedAt)}</Field>
        </FieldGrid>
      </Section>

      <Section title="Provider">
        <FieldGrid>
          <Field label="Provider">
            {PROVIDER_LABEL[game.provider as GameProvider] ?? game.provider}
          </Field>
          <Field label="Game ID">{game.providerGameId ?? "—"}</Field>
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

function PlatformBadges({ game }: { game: GameDetail }) {
  const platforms: { label: string; show: boolean }[] = [
    { label: "Desktop", show: game.desktopCompatible },
    { label: "iOS", show: game.mobilePlatforms.includes("ios") },
    { label: "Android", show: game.mobilePlatforms.includes("android") },
  ];

  const visible = platforms.filter((p) => p.show);

  if (visible.length === 0) {
    return <span className="text-muted-foreground">No platforms specified</span>;
  }

  return (
    <div className="flex flex-wrap gap-1">
      {visible.map((p) => (
        <Badge key={p.label} variant="secondary" className="font-normal">
          {p.label}
        </Badge>
      ))}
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

function Field({
  label,
  children,
  span,
}: {
  label: string;
  children: React.ReactNode;
  span?: "full";
}) {
  return (
    <div className={cn("min-w-0", span === "full" && "col-span-2")}>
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
