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

export type TimeOffRow = { staff_id: string; starts_at: string; ends_at: string; reason?: string | null };
export type DayBlock = { staffId: string; start: number; end: number; whole: boolean; reason: string | null };

/** The blocked time (time off) that touches one local day, as minutes on that day. `whole` = the entire day. */
export function blocksOnDay(rows: TimeOffRow[], ymd: string, tz: string): DayBlock[] {
  const dayStart = zonedToUtc(ymd, 0, tz).getTime();
  const dayEnd = dayStart + 24 * 3_600_000;
  return rows
    .filter((r) => new Date(r.starts_at).getTime() < dayEnd && new Date(r.ends_at).getTime() > dayStart)
    .map((r) => {
      const start = minutesOnDay(r.starts_at, ymd, tz), end = minutesOnDay(r.ends_at, ymd, tz);
      return { staffId: r.staff_id, start, end, whole: start === 0 && end >= 1380, reason: r.reason ?? null };
    })
    .sort((a, b) => a.start - b.start);
}
