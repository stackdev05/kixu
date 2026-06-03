export type ProviderName = "gamepix" | "gamedistribution" | "gamemonetize";
export type RunStatus = "running" | "success" | "partial" | "failed";

export interface StartRunResult {
  id: string;
  provider: ProviderName;
  status: "running";
}

export interface IngestRun {
  id: string;
  provider: ProviderName;
  status: RunStatus;
  triggeredBy: string | null;
  startedAt: string;
  finishedAt: string | null;
  gamesInserted: number;
  gamesUpdated: number;
  gamesSkipped: number;
  errorMessage: string | null;
  progress: number;
  durationMs: number;
}

export const PROVIDER_NAMES: ProviderName[] = ["gamepix", "gamemonetize", "gamedistribution"];
export const RUN_STATUSES: RunStatus[] = ["running", "success", "partial", "failed"];

export const PROVIDER_LABEL: Record<ProviderName, string> = {
  gamepix: "GamePix",
  gamedistribution: "GameDistribution",
  gamemonetize: "GameMonetize",
};

export const STATUS_LABEL: Record<RunStatus, string> = {
  running: "Running",
  success: "Success",
  partial: "Partial",
  failed: "Failed",
};

export const STATUS_VARIANT: Record<RunStatus, "default" | "secondary" | "outline" | "destructive"> = {
  running: "secondary",
  success: "default",
  partial: "outline",
  failed: "destructive",
};

export const PROVIDER_CLASS: Record<ProviderName, string> = {
  gamepix: "border-purple-400 text-purple-600 dark:text-purple-400",
  gamemonetize: "border-orange-400 text-orange-600 dark:text-orange-400",
  gamedistribution: "border-slate-400 text-slate-600 dark:text-slate-400",
};
