export function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n >= 1 ? n : fallback;
}

export function parseAllowedInt(value: string | null, fallback: number, allowed: readonly number[]): number {
  const n = parsePositiveInt(value, fallback);
  return (allowed as number[]).includes(n) ? n : fallback;
}

export function parseEnum<T extends string>(value: string | null, allowed: readonly T[]): T | undefined {
  return value && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}
