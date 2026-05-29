import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { useUpdateGameStatus } from "./hooks";
import { transitionsFor, type StatusTransition } from "./status-transitions";
import { STATUS_LABEL, type GameDetail, type GameStatus } from "./types";

const STATUS_VARIANT: Record<GameStatus, "default" | "secondary" | "destructive"> = {
  draft: "secondary",
  published: "default",
  rejected: "destructive",
};

interface Props {
  game: GameDetail;
}

export function GameStatusCard({ game }: Props) {
  const mutation = useUpdateGameStatus(game.id);
  const [pendingConfirm, setPendingConfirm] = useState<StatusTransition | null>(null);

  const status = game.status as GameStatus;
  const transitions = transitionsFor(status);

  const apply = async (transition: StatusTransition) => {
    try {
      await mutation.mutateAsync(transition.next);
      toast.success(`Status changed to ${STATUS_LABEL[transition.next]}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setPendingConfirm(null);
    }
  };

  const onTransitionClick = (transition: StatusTransition) => {
    if (transition.confirm) {
      setPendingConfirm(transition);
    } else {
      void apply(transition);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle>Status</CardTitle>
        <Badge variant={STATUS_VARIANT[status]} className="text-sm">
          {STATUS_LABEL[status]}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {transitions.map((t) => (
            <Button
              key={t.next}
              variant={t.variant}
              disabled={mutation.isPending}
              onClick={() => onTransitionClick(t)}
            >
              {t.label}
            </Button>
          ))}
        </div>
        {game.reviewedAt && (
          <p className="text-xs text-muted-foreground">
            Last reviewed{" "}
            <time dateTime={game.reviewedAt}>
              {formatDistanceToNow(new Date(game.reviewedAt), { addSuffix: true })}
            </time>
            {game.reviewedBy?.email ? <> by {game.reviewedBy.email}</> : null}
          </p>
        )}
      </CardContent>

      <AlertDialog
        open={pendingConfirm !== null}
        onOpenChange={(open) => !open && setPendingConfirm(null)}
      >
        {pendingConfirm?.confirm && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{pendingConfirm.confirm.title}</AlertDialogTitle>
              <AlertDialogDescription>{pendingConfirm.confirm.body}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => void apply(pendingConfirm)}
                disabled={mutation.isPending}
              >
                {pendingConfirm.label}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </Card>
  );
}
