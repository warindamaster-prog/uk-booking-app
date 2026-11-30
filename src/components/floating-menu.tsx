"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useT } from "@/lib/i18n/client";

export type FloatingLink = { href: string; label: string };

/** A round button fixed to the bottom-right corner on phones and tablets only (hidden from 1024px, where the side menu is). */
export function FloatingMenu({ quick, pages }: { quick: FloatingLink[]; pages: FloatingLink[] }) {
  const t = useT();
  const path = usePathname();
  // The menu is open for one page only: going to another page closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const setOpen = (v: boolean | ((o: boolean) => boolean)) => setOpenOn((cur) => ((typeof v === "function" ? v(cur === path) : v) ? path : null));
  // Choosing a link always closes the menu, also when it leads to the page the person is already on (then the page goes back to the top).
  const choose = (href: string) => {
    setOpenOn(null);
    if (href.split("?")[0] === path) window.scrollTo({ top: 0, behavior: "smooth" });
  };
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpenOn(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="lg:hidden">
      {open && <button type="button" aria-label={t("Close menu")} onClick={() => setOpen(false)} className="fixed inset-0 z-30 bg-black/30" />}
      {open && (
        <div role="dialog" aria-label={t("Menu")} className="fixed bottom-24 right-4 z-40 max-h-[70vh] w-[min(18rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-stone-200 bg-white p-2 shadow-xl">
          <ul className="space-y-1">
            {quick.map((l) => (
              <li key={l.href}><Link href={l.href} onClick={() => choose(l.href)} className="flex min-h-12 items-center rounded-xl bg-[color:var(--brand-soft,#e9efdc)] px-4 text-base font-semibold text-[color:var(--brand-text,#3c6132)]">{l.label}</Link></li>
            ))}
          </ul>
          <ul className="mt-2 space-y-0.5 border-t border-stone-200 pt-2">
            {pages.map((l) => (
              <li key={l.href}><Link href={l.href} onClick={() => choose(l.href)} className="flex min-h-11 items-center rounded-lg px-4 text-sm hover:bg-stone-50">{l.label}</Link></li>
            ))}
            <li>
              <form action="/auth/signout" method="post"><button type="submit" className="flex min-h-11 w-full items-center rounded-lg px-4 text-sm underline">{t("Log out")}</button></form>
            </li>
          </ul>
        </div>
      )}
      <button type="button" aria-expanded={open} aria-label={open ? t("Close menu") : t("Open menu")} onClick={() => setOpen((o) => !o)}
        className="fixed bottom-5 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[color:var(--brand,#34553e)] text-[color:var(--brand-on,#fff)] shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--brand-ring,#397451)] focus-visible:ring-offset-2">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
    </div>
  );
}
