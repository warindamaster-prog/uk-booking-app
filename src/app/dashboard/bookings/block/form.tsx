"use client";

import { useActionState } from "react";
import { addBlock } from "./actions";
import { Field, FormError, SubmitButton } from "@/components/ui";
import { TimeSelect } from "@/components/time-select";
import type { FormState } from "@/lib/form";
import { useT } from "@/lib/i18n/client";

const box = "block min-h-12 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base";

export function BlockTimeForm({ staff, today }: { staff: { id: string; name: string }[]; today: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<FormState, FormData>(addBlock, {});
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormError message={state.error} />
      {state.message && <p role="status" className="rounded-lg border border-[color:var(--brand-border,#dce5ca)] bg-[color:var(--brand-soft,#edf2e1)] p-3 text-sm">{t(state.message)}</p>}
      {staff.length > 1 && (
        <div className="space-y-1">
          <label htmlFor="staffId" className="block text-sm font-medium">{t("Whose time")}</label>
          <select id="staffId" name="staffId" defaultValue={v.staffId || staff[0].id} className={box}>
            {staff.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      )}
      {staff.length === 1 && <input type="hidden" name="staffId" value={staff[0].id} />}
      <Field label="Date" name="date" type="date" required defaultValue={v.date || today} errors={e.date} />
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <span className="block text-sm font-medium">{t("From")}</span>
          <TimeSelect key={`s${v.start ?? ""}`} id="start" name="start" label={t("From")} defaultValue={v.start} invalid={!!e.start} />
          {e.start && <p className="text-sm text-red-700">{t(e.start[0])}</p>}
        </div>
        <div className="space-y-1">
          <span className="block text-sm font-medium">{t("To")}</span>
          <TimeSelect key={`e${v.end ?? ""}`} id="end" name="end" label={t("To")} defaultValue={v.end} invalid={!!e.end} />
          {e.end && <p className="text-sm text-red-700">{t(e.end[0])}</p>}
        </div>
      </div>
      <Field label="Note (optional)" name="reason" maxLength={200} autoComplete="off" defaultValue={v.reason} errors={e.reason} />
      <SubmitButton pending={pending}>Block this time</SubmitButton>
    </form>
  );
}
