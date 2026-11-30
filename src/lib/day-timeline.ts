/** Helpers for the day timeline shown when blocking time. All numbers are minutes since local midnight in the shop's time zone. */
import { zonedToUtc } from "./time";

export type Span = { start: number; end: number; label?: string };
export type DayTimeline = { working: Span[]; bookings: Span[]; blocks: Span[] };

/** An instant as minutes since local midnight of `ymd`, clamped to the day (0 to 1440). */
export function minutesOnDay(iso: string | Date, ymd: string, tz: string): number {
  const mid = zonedToUtc(ymd, 0, tz).getTime();
  const m = Math.round((new Date(iso).getTime() - mid) / 60_000);
  return Math.max(0, Math.min(1440, m));
}

/** The parts of the day that are NOT inside any of the given spans (used to hatch the hours the person does not work). */
export function gaps(spans: Span[], from = 0, to = 1440): Span[] {
  const sorted = [...spans].sort((a, b) => a.start - b.start);
  const out: Span[] = [];
  let cur = from;
  for (const s of sorted) {
    if (s.start > cur) out.push({ start: cur, end: Math.min(s.start, to) });
    cur = Math.max(cur, s.end);
  }
  if (cur < to) out.push({ start: cur, end: to });
  return out.filter((g) => g.end > g.start);
}

export const overlaps = (a: Span, b: Span) => a.start < b.end && b.start < a.end;
