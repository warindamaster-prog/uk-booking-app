"use client";

import { useEffect, useRef, useState } from "react";
import { gaps, overlaps, type DayTimeline, type Span } from "@/lib/day-timeline";
import { TimeSelect } from "@/components/time-select";
import { hhmmToMinutes, minutesToHhmm } from "@/lib/time";
import { useT } from "@/lib/i18n/client";

const STEP = 15;                  // minutes per tappable row
const ROW = 28;                   // px per row
const px = (min: number) => (min / STEP) * ROW;

/**
 * A popup with one person's day as a timeline (like a phone calendar): bookings and blocked time are shown, hours they do not work are hatched.
 * Tap a start row, then an end row. onPick receives "HH:MM" strings.
 */
export function DayPicker({ data, failed, from, to, onClose, onPick }: {
  /** null while loading */
  data: DayTimeline | null; failed: boolean; from: string; to: string;
  onClose: () => void; onPick: (from: string, to: string) => void;
}) {
  const t = useT();
  const hh = (s: string) => { const m = /^(\d\d):(\d\d)$/.exec(s); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
  const [start, setStart] = useState<number | null>(() => hh(from));
  const [end, setEnd] = useState<number | null>(() => hh(to));
  const [taps, setTaps] = useState(0); // changes when the calendar is tapped, so the two time boxes show the new values
  const scroller = useRef<HTMLDivElement>(null);

  // Once the day has loaded, scroll to the first working hour (or 08:00).
  useEffect(() => {
    if (!data) return;
    const first = data.working[0]?.start ?? 480;
    scroller.current?.scrollTo({ top: Math.max(0, px(first) - 40) });
  }, [data]);

  const tap = (m: number) => {
    setTaps((n) => n + 1);
    if (start === null || end !== null) { setStart(m); setEnd(null); return; }
    if (m < start) { setStart(m); return; }
    setEnd(m + STEP);
  };
  const chosen: Span | null = start !== null && end !== null && end > start ? { start, end } : null;
  const clash = chosen && data ? data.bookings.some((b) => overlaps(b, chosen)) : false;
  const rows = Array.from({ length: 1440 / STEP }, (_, i) => i * STEP);
  const away = data ? gaps(data.working) : [];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" role="dialog" aria-modal="true" aria-label={t("Choose a time")}>
      <div className="flex max-h-[92vh] w-full max-w-md flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl">
        <div className="space-y-3 border-b border-stone-200 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold">{t("Choose a time")}</p>
              <p className="text-sm text-stone-600">{start === null ? t("Tap where it starts.") : end === null ? t("Now tap the last slot it covers.") : t("Tap the calendar, or change the times here.")}</p>
            </div>
            <button type="button" onClick={onClose} className="min-h-11 rounded-lg px-3 text-sm underline">{t("Cancel")}</button>
          </div>
          {/* Exact times, to the minute (5-minute steps): for example a 5-minute buffer. Tapping the calendar fills these in, and the other way round. */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="flex items-center gap-2 text-sm">{t("From")}
              <TimeSelect key={`f${taps}`} id="dp-from" name="dp-from" label={t("From")} defaultValue={start === null ? "" : minutesToHhmm(start)}
                onChange={(v) => { setStart(hhmmToMinutes(v)); }} />
            </span>
            <span className="flex items-center gap-2 text-sm">{t("To")}
              <TimeSelect key={`t${taps}`} id="dp-to" name="dp-to" label={t("To")} defaultValue={end === null ? "" : minutesToHhmm(end)}
                onChange={(v) => { setEnd(hhmmToMinutes(v)); }} />
            </span>
          </div>
        </div>
        <div ref={scroller} className="relative min-h-[40vh] flex-1 overflow-y-auto">
          {failed && <p className="p-4 text-sm">{t("Something went wrong. Please try again.")}</p>}
          {!data && !failed && <p className="p-4 text-sm">{t("Please wait…")}</p>}
          {data && (
            <div className="relative ml-14 mr-2" style={{ height: px(1440) }}>
              {rows.map((m) => (
                <button key={m} type="button" onClick={() => tap(m)} aria-label={minutesToHhmm(m)}
                  className={`absolute left-0 right-0 border-t ${m % 60 === 0 ? "border-stone-300" : "border-stone-100"}`} style={{ top: px(m), height: ROW }}>
                  {m % 60 === 0 && <span className="pointer-events-none absolute -left-14 top-0 w-12 pt-1 text-right text-xs text-stone-500">{minutesToHhmm(m)}</span>}
                </button>
              ))}
              {[...away, ...data.blocks].map((g, i) => (
                <div key={`g${i}`} className="pointer-events-none absolute left-0 right-0 border-y border-stone-200 bg-[repeating-linear-gradient(135deg,#f1f1ee,#f1f1ee_4px,#e4e4df_4px,#e4e4df_5px)]"
                  style={{ top: px(g.start), height: px(g.end - g.start) }}>
                  {g.label && <span className="m-1 block truncate text-xs text-stone-600">{g.label}</span>}
                </div>
              ))}
              {data.bookings.map((b, i) => (
                <div key={`b${i}`} className="pointer-events-none absolute left-1 right-1 overflow-hidden rounded-md border border-[color:var(--brand,#34553e)] bg-[color:var(--brand-soft,#e9efdc)] px-2 py-1 text-xs"
                  style={{ top: px(b.start), height: Math.max(px(b.end - b.start), ROW) }}>
                  <span className="font-semibold">{minutesToHhmm(b.start)}–{minutesToHhmm(b.end)}</span> {b.label}
                </div>
              ))}
              {chosen && (
                <div className="pointer-events-none absolute left-0 right-0 rounded-md border-2 border-amber-600 bg-amber-300/50" style={{ top: px(chosen.start), height: px(chosen.end - chosen.start) }} />
              )}
              {start !== null && !chosen && (
                <div className="pointer-events-none absolute left-0 right-0 border-2 border-amber-600 bg-amber-300/50" style={{ top: px(start), height: ROW }} />
              )}
            </div>
          )}
        </div>
        <div className="space-y-2 border-t border-stone-200 p-4">
          {clash && <p role="alert" className="text-sm text-red-700">{t("This overlaps a booking, so it cannot be blocked. Choose a time without a booking.")}</p>}
          <button type="button" disabled={!chosen || clash} onClick={() => chosen && onPick(minutesToHhmm(chosen.start), minutesToHhmm(chosen.end))}
            className="min-h-12 w-full rounded-lg bg-[color:var(--brand,#34553e)] px-4 text-base font-semibold text-[color:var(--brand-on,#fff)] disabled:opacity-50">{t("Use this time")}</button>
        </div>
      </div>
    </div>
  );
}
