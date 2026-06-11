export type ClassificationRunKind = "generate_incremental" | "generate_full" | "calculate";
export type ClassificationRunStatus = "running" | "success" | "partial" | "failed";

export interface ClassificationRun {
  id: string;
  kind: ClassificationRunKind;
  status: ClassificationRunStatus;
  triggeredBy: string | null;
  startedAt: string;
  finishedAt: string | null;
  tagsProcessed: number;
  tagsMapped: number;
  tagsSkipped: number;
  gamesProcessed: number;
  gamesClassified: number;
  gamesUnclassified: number;
  errorMessage: string | null;
  durationMs: number;
}

export interface StartClassificationRunResult {
  id: string;
  kind: ClassificationRunKind;
  status: "running";
}

export interface ClassificationStatus {
  unmappedTagsCount: number;
  categoriesChangedSinceMapping: boolean;
  mappingChangedSinceCalculation: boolean;
  totalTags: number;
  totalCategories: number;
  totalMappings: number;
  totalGamesClassified: number;
  totalGamesUnclassified: number;
  lastGenerate: ClassificationRun | null;
  lastCalculate: ClassificationRun | null;
  activeRun: ClassificationRun | null;
}

export interface MappingRow {
  tagId: string;
  tagSlug: string;
  tagName: string;
  categoryId: string | null;
  categorySlug: string | null;
  categoryName: string | null;
  isManualOverride: boolean;
  updatedAt: string | null;
}

export interface MappingsSummary {
  byCategory: Record<string, number>;
  nullCount: number;
  mappedCount: number;
  totalMappings: number;
  unmappedTagsCount: number;
}

export const RUN_KINDS: ClassificationRunKind[] = ["generate_incremental", "generate_full", "calculate"];
export const RUN_STATUSES: ClassificationRunStatus[] = ["running", "success", "partial", "failed"];

export const RUN_KIND_LABEL: Record<ClassificationRunKind, string> = {
  generate_incremental: "Generate (incremental)",
  generate_full: "Generate (full)",
  calculate: "Calculate games",
};

export const RUN_STATUS_LABEL: Record<ClassificationRunStatus, string> = {
  running: "Running",
  success: "Success",
  partial: "Partial",
  failed: "Failed",
};

export const RUN_STATUS_VARIANT: Record<
  ClassificationRunStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  running: "secondary",
  success: "default",
  partial: "outline",
  failed: "destructive",
};

export function isGenerateKind(kind: ClassificationRunKind): boolean {
  return kind === "generate_incremental" || kind === "generate_full";
}
