"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";

/** A button that opens the phone's or browser's date picker and goes to `${base}date=<picked day>` (base already ends in ? or &). */
export function SelectDateButton({ base, value, label, className }: { base: string; value: string; label: string; className: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  return (
    <span className="relative inline-flex">
      <button type="button" className={className} onClick={() => { const el = input.current; if (!el) return; try { el.showPicker(); } catch { el.focus(); el.click(); } }}>{label}</button>
      <input ref={input} type="date" aria-label={label} defaultValue={value} tabIndex={-1}
        onChange={(e) => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) router.push(`${base}date=${e.target.value}`); }}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0" />
    </span>
  );
}
