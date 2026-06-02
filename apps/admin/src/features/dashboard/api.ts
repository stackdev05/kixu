import { apiFetch } from "@/lib/api";
import type { ProviderName, RunStatus } from "@/features/ingest/types";

export interface DashboardGamesStats {
  published: number;
  drafts: number;
  rejected: number;
  total: number;
}

export interface DashboardProviderStats {
  provider: ProviderName;
  gameCount: number;
  lastRunAt: string | null;
  lastRunStatus: RunStatus | null;
}

export interface DashboardStats {
  games: DashboardGamesStats;
  providers: DashboardProviderStats[];
}

export function getStats(): Promise<DashboardStats> {
  return apiFetch<DashboardStats>("/admin/dashboard/stats");
}
