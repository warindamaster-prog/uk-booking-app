"use client";

import { useState } from "react";
import { useT } from "@/lib/i18n/client";

/**
 * "How many people": a drop-down of 1 to 10 and "Other", which shows a box to type a bigger number. Exactly one field named `name`
 * is ever sent with the form (the drop-down, or the box when "Other" is chosen). `value` is the number as text; "" while it is being typed.
 */
export function SeatsPicker({ value, onChange, label, hint, error, id = "seats", name = "seats" }: {
  value: string; onChange: (v: string) => void; label: string; hint?: string; error?: string; id?: string; name?: string;
}) {
  const t = useT();
  const n = /^\d+$/.test(value) ? Number(value) : NaN;
  const [other, setOther] = useState(Number.isInteger(n) && n > 10);
  const hintId = `${id}-hint`;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-[color:var(--brand-text,#2d4a38)] dark:text-inherit">{t(label)}</label>
      <select id={id} name={other ? undefined : name} required value={other ? "other" : value}
        onChange={(ev) => { if (ev.target.value === "other") { setOther(true); onChange(""); } else { setOther(false); onChange(ev.target.value); } }}
        aria-invalid={error ? true : undefined} aria-describedby={hint ? hintId : undefined}
        className="block min-h-12 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base text-[color:var(--brand-ink,#24392e)] outline-none focus:border-[color:var(--brand,#34553e)] focus:ring-2 focus:ring-[color:var(--brand-ring,#397451)]/40 aria-[invalid=true]:border-red-600">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((k) => <option key={k} value={k}>{k}</option>)}
        <option value="other">{t("Other")}</option>
      </select>
      {other && (
        <input name={name} type="text" inputMode="numeric" required autoFocus value={value} onChange={(ev) => onChange(ev.target.value)} maxLength={2}
          aria-label={t("Number of people")} placeholder={t("Number of people")}
          className="mt-2 block min-h-12 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base outline-none focus:border-[color:var(--brand,#34553e)] focus:ring-2 focus:ring-[color:var(--brand-ring,#397451)]/40" />
      )}
      {hint && <p id={hintId} className="text-sm text-[color:var(--brand-muted,#6b756d)]">{t(hint)}</p>}
      {error && <p className="text-sm text-red-700 dark:text-red-400">{t(error)}</p>}
    </div>
  );
}
