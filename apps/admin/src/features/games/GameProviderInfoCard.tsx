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
