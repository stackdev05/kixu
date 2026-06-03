export interface Category {
  id: string;
  slug: string;
  name: string;
  thumbnailUrl: string | null;
  gamesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryInput {
  name: string;
  slug: string;
  thumbnailUrl?: string | null;
}

export type CategoryUpdate = Partial<CategoryInput>;

export interface CategoryInUseError {
  code: "CATEGORY_IN_USE";
  gamesCount: number;
}

export interface CategoryDeleteResult {
  gamesAffected: number;
}

export interface BulkDeleteResult {
  deleted: number;
  notFound: number;
  gamesAffected: number;
}

export interface MergeTarget {
  mode: "existing" | "new";
  id?: string;
  name?: string;
  slug?: string;
}

export interface MergeResult {
  gamesAffected: number;
  deletedIds: string[];
  target: { id: string; name: string; slug: string };
}
