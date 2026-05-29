export interface Category {
  id: string;
  slug: string;
  name: string;
  gamesCount: number;
  createdAt: string;
}

export interface CategoryInput {
  name: string;
  slug: string;
}

export type CategoryUpdate = Partial<CategoryInput>;

export interface CategoryInUseError {
  code: "CATEGORY_IN_USE";
  gamesCount: number;
}
