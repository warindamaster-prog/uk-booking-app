import { getT } from "@/lib/i18n/server";
import { minutesToHhmm } from "@/lib/time";
import type { DayBlock } from "@/lib/day-timeline";

/** Blocked time for one day, shown with the bookings so the owner sees why a time is not free. */
export async function BlockedTime({ blocks, names, showName }: { blocks: DayBlock[]; names: Map<string, string>; showName: boolean }) {
  const t = await getT();
  if (!blocks.length) return null;
  return (
    <ul className="space-y-2" aria-label={t("Blocked time")}>
      {blocks.map((b, i) => (
        <li key={i} className="rounded-lg border border-dashed border-stone-300 bg-[repeating-linear-gradient(135deg,#f6f6f3,#f6f6f3_6px,#ecece7_6px,#ecece7_7px)] px-3 py-2 text-sm">
          <span className="font-semibold">{b.whole ? t("Day off") : `${t("Reserved")} ${minutesToHhmm(b.start)}–${minutesToHhmm(b.end)}`}</span>
          {showName && names.get(b.staffId) ? ` · ${names.get(b.staffId)}` : ""}
          {b.reason ? ` · ${b.reason}` : ""}
        </li>
      ))}
    </ul>
  );
}
