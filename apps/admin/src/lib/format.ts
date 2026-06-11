import { formatDistanceToNow } from "date-fns";

const numberFmt = new Intl.NumberFormat("en-US");

export function formatNumber(n: number): string {
  return numberFmt.format(n);
}

export function relative(iso: string): string {
  try {
    return formatDistanceToNow(new Date(iso), { addSuffix: true });
  } catch {
    return "—";
  }
}

export function formatDuration(ms: number): string {
  if (ms < 0) ms = 0;
  const totalSeconds = Math.floor(ms / 1000);
  const totalMinutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours > 0) return `${hours}h ${mins}m ${seconds}s`;
  if (mins === 0) return `${seconds}s`;
  return `${mins}m ${seconds}s`;
}
