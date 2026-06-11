import { supabase } from "@/lib/supabase";

const baseUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code: string | null = null,
    public readonly details: unknown = null,
    public readonly body: unknown = null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface PagedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

type QueryValue = string | number | boolean | null | undefined;

export interface ApiFetchOptions extends RequestInit {
  query?: Record<string, QueryValue | QueryValue[]>;
  json?: unknown;
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { query, json, headers: headerInit, body: rawBody, ...rest } = options;

  const { data } = await supabase.auth.getSession();
  const headers = new Headers(headerInit);
  headers.set("Accept", "application/json");
  if (data.session?.access_token) {
    headers.set("Authorization", `Bearer ${data.session.access_token}`);
  }

  let body = rawBody;
  if (json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(json);
  }

  const url = `${baseUrl}${path}${buildQuery(query)}`;
  const res = await fetch(url, { ...rest, headers, body });
  const text = await res.text();
  const parsed = text ? safeJson(text) : null;

  if (!res.ok) {
    throw parseError(res, parsed);
  }

  return parsed as T;
}

export async function apiFetchMultipart<T>(path: string, formData: FormData): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const headers = new Headers();
  headers.set("Accept", "application/json");
  if (data.session?.access_token) {
    headers.set("Authorization", `Bearer ${data.session.access_token}`);
  }

  const url = `${baseUrl}${path}`;
  const res = await fetch(url, { method: "POST", headers, body: formData });
  const text = await res.text();
  const parsed = text ? safeJson(text) : null;

  if (!res.ok) {
    throw parseError(res, parsed);
  }

  return parsed as T;
}

function buildQuery(query?: Record<string, QueryValue | QueryValue[]>): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item === undefined || item === null) continue;
        params.append(key, String(item));
      }
    } else {
      params.append(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

function parseError(res: Response, body: unknown): ApiError {
  if (body && typeof body === "object") {
    const obj = body as Record<string, unknown>;
    const message = typeof obj.message === "string" ? obj.message : res.statusText;
    const code = typeof obj.code === "string" ? obj.code : null;
    const details = "details" in obj ? obj.details : null;
    return new ApiError(res.status, message, code, details, body);
  }
  return new ApiError(res.status, res.statusText || `Request failed (${res.status})`, null, null, body);
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
