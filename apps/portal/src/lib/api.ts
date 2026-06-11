import { createClient } from "@/lib/supabase/client";
import type {
  CategoryDetail,
  CategorySummary,
  DeveloperDetail,
  DeveloperSummary,
  GameDetail,
  GameSummary,
  LandingLayoutResponse,
  PaginatedResponse,
} from "@/lib/types";

const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code: string | null = null,
    public readonly body: unknown = null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type QueryValue = string | number | boolean | null | undefined;

interface ApiFetchOptions extends RequestInit {
  query?: Record<string, QueryValue>;
  json?: unknown;
}

async function getAccessToken(): Promise<string | null> {
  try {
    const { data } = await createClient().auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { query, json, headers: headerInit, body: rawBody, ...rest } = options;

  const headers = new Headers(headerInit);
  headers.set("Accept", "application/json");

  const token = await getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let body = rawBody;
  if (json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(json);
  }

  const res = await fetch(`${baseUrl}${path}${buildQuery(query)}`, { ...rest, headers, body });
  const text = await res.text();
  const parsed = text ? safeJson(text) : null;

  if (!res.ok) throw parseError(res, parsed);
  return parsed as T;
}

function buildQuery(query?: Record<string, QueryValue>): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    params.append(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

function parseError(res: Response, body: unknown): ApiError {
  if (body && typeof body === "object") {
    const obj = body as Record<string, unknown>;
    const message = typeof obj.message === "string" ? obj.message : res.statusText;
    const code = typeof obj.code === "string" ? obj.code : null;
    return new ApiError(res.status, message, code, body);
  }
  return new ApiError(res.status, res.statusText || `Request failed (${res.status})`, null, body);
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// Shared page size for game grids: the server-rendered first page and the
// client infinite-scroll pages must match, or paginated offsets skip games.
export const GAMES_PAGE_SIZE = 68;

export interface GetGamesParams {
  categorySlug?: string;
  developerSlug?: string;
  q?: string;
  sort?: "popular" | "newest";
  page?: number;
  limit?: number;
}

export function getGames(params: GetGamesParams = {}): Promise<PaginatedResponse<GameSummary>> {
  return apiFetch<PaginatedResponse<GameSummary>>("/games", { query: { ...params } });
}

export function getGame(slug: string): Promise<GameDetail> {
  return apiFetch<GameDetail>(`/games/${encodeURIComponent(slug)}`);
}

export function getCategories(): Promise<CategorySummary[]> {
  return apiFetch<CategorySummary[]>("/categories");
}

export function getCategory(slug: string): Promise<CategoryDetail> {
  return apiFetch<CategoryDetail>(`/categories/${encodeURIComponent(slug)}`);
}

export function getDevelopers(): Promise<DeveloperSummary[]> {
  return apiFetch<DeveloperSummary[]>("/developers");
}

export function getDeveloper(slug: string): Promise<DeveloperDetail> {
  return apiFetch<DeveloperDetail>(`/developers/${encodeURIComponent(slug)}`);
}

export async function recordPlay(gameSlug: string): Promise<void> {
  await apiFetch<{ success: boolean }>("/play-events", { method: "POST", json: { gameSlug } });
}

export function search(q: string, categorySlug?: string): Promise<GameSummary[]> {
  return apiFetch<GameSummary[]>("/search", { query: { q, categorySlug } });
}

export function getLandingLayout(): Promise<LandingLayoutResponse> {
  return apiFetch<LandingLayoutResponse>("/layout/landing");
}
