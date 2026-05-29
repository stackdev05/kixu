import { format } from "date-fns";
import { ExternalLink } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { PROVIDER_LABEL, type GameDetail, type GameProvider } from "./types";

interface Props {
  game: GameDetail;
}

export function GameProviderInfoCard({ game }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Provider info</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <Field label="Provider">
            {PROVIDER_LABEL[game.provider as GameProvider] ?? game.provider}
          </Field>
          <Field label="Provider game ID">{game.providerGameId ?? "—"}</Field>
          <Field label="Namespace">{game.providerNamespace ?? "—"}</Field>
          <Field label="Source URL">
            {game.sourceUrl ? (
              <a
                href={game.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline"
              >
                <span className="truncate">{game.sourceUrl}</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            ) : (
              "—"
            )}
          </Field>
          <Field label="Provider published">{formatDate(game.providerPublishedAt)}</Field>
          <Field label="Provider updated">{formatDate(game.providerUpdatedAt)}</Field>
        </dl>

        <details className="group rounded-md border bg-muted/30">
          <summary className="cursor-pointer list-none px-4 py-2 text-sm font-medium text-foreground">
            Provider payload
            <span className="ml-2 text-xs text-muted-foreground group-open:hidden">
              (click to expand)
            </span>
          </summary>
          <pre className="max-h-80 overflow-auto border-t bg-background px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            {game.providerPayload ? JSON.stringify(game.providerPayload, null, 2) : "null"}
          </pre>
        </details>
      </CardContent>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="truncate text-foreground">{children}</dd>
    </div>
  );
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return format(new Date(iso), "PPp");
  } catch {
    return "—";
  }
}
