import { useCallback, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/state/ErrorState";
import { LoadingState } from "@/components/state/LoadingState";
import { ApiError } from "@/lib/api";
import { useUnsavedChangesWarning } from "@/lib/useUnsavedChangesWarning";

import { GameForm, type GameFormHandlers } from "./GameForm";
import { GameProviderInfoCard } from "./GameProviderInfoCard";
import { GameStatusCard } from "./GameStatusCard";
import { useCreateGame, useGameDetail, useUpdateGame } from "./hooks";
import type {
  CreateGameInput,
  GameDetail,
  GameStatus,
  UpdateGameInput,
} from "./types";
import { toMobilePlatforms, type GameFormOutput } from "./form-schema";

interface Props {
  mode: "create" | "edit";
}

export function GameFormPage({ mode }: Props) {
  const navigate = useNavigate();
  const params = useParams<{ id: string }>();
  const gameId = mode === "edit" ? params.id ?? null : null;

  const detailQuery = useGameDetail(gameId);

  if (mode === "edit") {
    if (detailQuery.isLoading) {
      return <LoadingState label="Loading game…" />;
    }
    if (detailQuery.isError) {
      return <ErrorState error={detailQuery.error} onRetry={() => void detailQuery.refetch()} />;
    }
    if (!detailQuery.data) return null;
    return <GameFormPageInner mode="edit" game={detailQuery.data} navigate={navigate} />;
  }

  return <GameFormPageInner mode="create" navigate={navigate} />;
}

interface InnerProps {
  mode: "create" | "edit";
  game?: GameDetail;
  navigate: ReturnType<typeof useNavigate>;
}

function GameFormPageInner({ mode, game, navigate }: InnerProps) {
  const [dirty, setDirty] = useState(false);
  const handlersRef = useRef<GameFormHandlers | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [bypassBlock, setBypassBlock] = useState(false);

  const createMutation = useCreateGame();
  const updateMutation = useUpdateGame(game?.id ?? "");

  const blocker = useUnsavedChangesWarning(dirty && !submitting && !bypassBlock);

  const handleRegister = useCallback((h: GameFormHandlers) => {
    handlersRef.current = h;
  }, []);

  const handleDirtyChange = useCallback((value: boolean) => {
    setDirty(value);
  }, []);

  const handleDiscard = () => {
    handlersRef.current?.reset();
  };

  const handleSubmit = async () => {
    const handlers = handlersRef.current;
    if (!handlers) return;
    setSubmitting(true);
    try {
      const values = await handlers.submit();
      if (!values) return;

      if (mode === "create") {
        const payload = toCreatePayload(values);
        const created = await createMutation.mutateAsync(payload);
        toast.success("Game created");
        setBypassBlock(true);
        navigate(`/games/${created.id}`, { replace: true });
      } else if (game) {
        const payload = toUpdatePayload(values);
        await updateMutation.mutateAsync(payload);
        toast.success("Changes saved");
        handlers.reset();
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        toast.error(err.message || "Slug already in use");
      } else {
        toast.error(err instanceof Error ? err.message : "Save failed");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const headerTitle =
    mode === "create" ? "New game" : game?.title ?? "Edit game";
  const status = (game?.status as GameStatus | undefined) ?? undefined;

  return (
    <div className="space-y-6 pb-32">
      <div className="space-y-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/games">
            <ArrowLeft className="h-4 w-4" />
            Back to games
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">{headerTitle}</h1>
        {mode === "edit" && game && (
          <p className="text-sm text-muted-foreground">
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{game.slug}</code>
          </p>
        )}
      </div>

      {mode === "edit" && game && <GameStatusCard game={game} />}

      <GameForm
        mode={mode}
        initial={game}
        status={status}
        onDirtyChange={handleDirtyChange}
        onRegister={handleRegister}
      />

      {mode === "edit" && game && <GameProviderInfoCard game={game} />}

      {(dirty || mode === "create") && (
        <StickySaveBar
          dirty={dirty}
          submitting={submitting}
          mode={mode}
          onDiscard={handleDiscard}
          onSave={() => void handleSubmit()}
        />
      )}

      <AlertDialog
        open={blocker.isBlocked}
        onOpenChange={(open) => {
          if (!open) blocker.reset();
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes. Leaving now will lose them.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => blocker.proceed()}>Discard</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

interface StickySaveBarProps {
  dirty: boolean;
  submitting: boolean;
  mode: "create" | "edit";
  onDiscard: () => void;
  onSave: () => void;
}

function StickySaveBar({ dirty, submitting, mode, onDiscard, onSave }: StickySaveBarProps) {
  const showDiscard = mode === "edit" && dirty;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-6 py-3 shadow-lg backdrop-blur md:pl-[15rem]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        <span className="text-sm text-muted-foreground">
          {mode === "create" ? "Fill in the details and create the game." : "Unsaved changes"}
        </span>
        <div className="flex items-center gap-2">
          {showDiscard && (
            <Button variant="outline" disabled={submitting} onClick={onDiscard}>
              Discard
            </Button>
          )}
          <Button disabled={submitting || (mode === "edit" && !dirty)} onClick={onSave}>
            {submitting
              ? "Saving…"
              : mode === "create"
                ? "Create game"
                : "Save changes"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function toCreatePayload(values: GameFormOutput): CreateGameInput {
  return {
    title: values.title,
    slug: values.slug || undefined,
    description: values.description || undefined,
    instructions: values.instructions || undefined,
    developer: values.developer || undefined,
    thumbnailUrl: values.thumbnailUrl || undefined,
    embedUrl: values.embedUrl,
    width: values.width,
    height: values.height,
    orientation: values.orientation || undefined,
    mobilePlatforms: toMobilePlatforms(values.iosCompatible, values.androidCompatible),
    desktopCompatible: values.desktopCompatible,
    categoryIds: values.categoryIds,
    tagIds: values.tagIds,
  };
}

function toUpdatePayload(values: GameFormOutput): UpdateGameInput {
  return {
    title: values.title,
    slug: values.slug || undefined,
    description: values.description || null,
    instructions: values.instructions || null,
    developer: values.developer || null,
    thumbnailUrl: values.thumbnailUrl || null,
    embedUrl: values.embedUrl,
    width: values.width ?? null,
    height: values.height ?? null,
    orientation: values.orientation || null,
    mobilePlatforms: toMobilePlatforms(values.iosCompatible, values.androidCompatible),
    desktopCompatible: values.desktopCompatible,
    categoryIds: values.categoryIds,
    tagIds: values.tagIds,
  };
}
