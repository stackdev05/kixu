export interface Tag {
  id: string;
  slug: string;
  name: string;
  gamesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TagInput {
  name: string;
  slug: string;
}

export type TagUpdate = Partial<TagInput>;

export interface TagDeleteResult {
  gamesAffected: number;
}

export type { BulkDeleteResult, MergeResult, MergeTarget } from "../categories/types";
