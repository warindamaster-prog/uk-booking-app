"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** A popup that lives in the address (?day=...): Escape, the backdrop and the Close link all go to closeHref. */
export function DayPopup({ closeHref, closeLabel, title, children }: { closeHref: string; closeLabel: string; title: string; children: React.ReactNode }) {
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") router.replace(closeHref, { scroll: false }); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, closeHref]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <Link href={closeHref} replace scroll={false} aria-label={closeLabel} className="absolute inset-0 bg-black/40" />
      <div className="relative flex max-h-[88vh] w-full max-w-md flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-stone-200 p-4">
          <h2 className="font-semibold">{title}</h2>
          <Link href={closeHref} replace scroll={false} className="min-h-11 rounded-lg px-3 text-sm leading-[2.75rem] underline">{closeLabel}</Link>
        </div>
        {children}
      </div>
    </div>
  );
}
