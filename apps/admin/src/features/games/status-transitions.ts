import type { GameStatus } from "./types";

export interface StatusTransition {
  next: GameStatus;
  label: string;
  variant: "default" | "destructive" | "secondary";
  confirm?: {
    title: string;
    body: string;
  };
}

const TRANSITIONS: Record<GameStatus, StatusTransition[]> = {
  draft: [
    {
      next: "published",
      label: "Publish",
      variant: "default",
      confirm: {
        title: "Publish game?",
        body: "This game will be visible to players.",
      },
    },
    {
      next: "rejected",
      label: "Reject",
      variant: "destructive",
      confirm: {
        title: "Reject game?",
        body: "This will hide it and prevent re-import as new.",
      },
    },
  ],
  published: [
    { next: "draft", label: "Move to draft", variant: "secondary" },
  ],
  rejected: [
    { next: "draft", label: "Reactivate to draft", variant: "secondary" },
  ],
};

export function transitionsFor(status: GameStatus): StatusTransition[] {
  return TRANSITIONS[status] ?? [];
}
