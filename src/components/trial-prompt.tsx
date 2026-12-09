"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n/client";

const EVENT = "trial-prompt-change";
const LATER_MS = 2 * 86_400_000; // "Remind me later" hides it for two days

const keyFor = (businessId: string) => `trial-prompt-until:${businessId}`;
const nowMs = () => Date.now();

function hiddenNow(businessId: string): boolean {
  try {
    const v = Number(window.localStorage.getItem(keyFor(businessId)));
    return Number.isFinite(v) && v > nowMs();
  } catch { return false; }
}
function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => { window.removeEventListener("storage", cb); window.removeEventListener(EVENT, cb); };
}

/**
 * A popup for the owner of a shop whose free trial is about to end (or has ended) with nothing paid yet. "Add a card or choose a plan" goes to
 * Billing. "Remind me later" hides it for two days on this device (browser storage only: nothing is saved on the server).
 */
export function TrialPrompt({ businessId, daysLeft }: { businessId: string; daysLeft: number }) {
  const t = useT();
  const path = usePathname() || "";
  const hidden = useSyncExternalStore(subscribe, () => hiddenNow(businessId), () => true); // hidden on the server, so nothing flashes
  if (hidden || path.startsWith("/dashboard/billing")) return null;

  const later = () => {
    try { window.localStorage.setItem(keyFor(businessId), String(nowMs() + LATER_MS)); } catch { /* the popup then simply returns on the next visit */ }
    window.dispatchEvent(new Event(EVENT));
  };
  const ended = daysLeft <= 0;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-labelledby="trial-prompt-h">
      <button type="button" aria-label={t("Remind me later")} onClick={later} className="absolute inset-0 bg-black/40" />
      <div className="relative w-full max-w-md space-y-4 rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl">
        <h2 id="trial-prompt-h" className="text-xl font-semibold">{ended ? t("Your free trial has ended") : t("Your free trial ends soon")}</h2>
        <p className="text-sm leading-6">
          {ended
            ? t("Your booking page is closed, so customers cannot book. Add a card or choose a plan to open it again.")
            : t("{left}. To keep your booking page open for customers, add a card or choose a plan before then. Nothing is charged during the trial.", { left: daysLeft === 1 ? t("1 day left") : t("{n} days left", { n: daysLeft }) })}
        </p>
        <div className="flex flex-col gap-2">
          <Link href="/dashboard/billing" onClick={later} className="flex min-h-12 items-center justify-center rounded-lg bg-[color:var(--brand,#34553e)] px-4 text-base font-semibold text-[color:var(--brand-on,#fff)]">{t("Add a card or choose a plan")}</Link>
          <button type="button" onClick={later} className="min-h-12 rounded-lg px-4 text-base font-medium underline">{t("Remind me later")}</button>
        </div>
      </div>
    </div>
  );
}
