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

export interface CategoryImportItem {
  slug: string;
  name: string;
}

export interface ImportCategoriesResult {
  created: number;
  skipped: number;
  invalid: number;
  invalidEntries: { index: number; reason: string }[];
}
