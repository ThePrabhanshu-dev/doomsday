// Display formatters for scores, time and percentages.

export function formatScore(value: number): string {
  return Math.max(0, Math.round(value)).toLocaleString('en-US');
}

export function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function formatSeconds(seconds: number): string {
  return `${Math.max(0, Math.ceil(seconds))}s`;
}

export function formatPercent(value: number): string {
  return `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`;
}
