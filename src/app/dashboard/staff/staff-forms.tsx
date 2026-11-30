"use client";

import { useActionState, useState } from "react";
import { addTimeOff, saveStaff, saveStaffPage } from "./actions";
import { Field, FormError, SubmitButton } from "@/components/ui";
import type { FormState } from "@/lib/form";
import { WEEKDAYS, RANGES_PER_DAY } from "@/lib/hours";
import { TimeSelect } from "@/components/time-select";
import { useT } from "@/lib/i18n/client";

function Message({ text }: { text?: string }) {
  const t = useT();
  if (!text) return null;
  return <p role="status" className="rounded-md border border-green-700 p-3 text-sm text-green-800 dark:text-green-400">{t(text)}</p>;
}

export function StaffForm({ defaults, levels }: {
  defaults: { id?: string; name: string; email: string; active: boolean; description: string; levelId: string };
  levels: { id: string; name: string }[];
}) {
  const t = useT();
  const [state, action, pending] = useActionState<FormState, FormData>(saveStaff, {});
  const v = state.values ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormError message={state.error} />
      <Message text={state.message} />
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      <Field label="Name" name="name" required maxLength={100} defaultValue={v.name ?? defaults.name} errors={state.fieldErrors?.name} />
      <Field label="Email (optional)" name="email" type="email" autoComplete="off" defaultValue={v.email ?? defaults.email}
        hint="Used for their own login later. Never shown to customers." errors={state.fieldErrors?.email} />
      {levels.length > 0 && (
        <div className="space-y-1">
          <label htmlFor="levelId" className="block text-sm font-medium">{t("Level")}</label>
          <select id="levelId" name="levelId" defaultValue={v.levelId ?? defaults.levelId}
            className="block w-full rounded-md border border-neutral-400 bg-transparent px-3 py-2 text-base">
            <option value="">{t("No level (standard prices)")}</option>
            {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
      )}
      <div className="space-y-1">
        <label htmlFor="description" className="block text-sm font-medium">{t("About (optional)")}</label>
        <textarea id="description" name="description" rows={3} maxLength={300} defaultValue={v.description ?? defaults.description}
          aria-describedby="description-hint"
          className="block w-full rounded-md border border-neutral-400 bg-transparent px-3 py-2 text-base" />
        <p id="description-hint" className="text-sm text-neutral-600 dark:text-neutral-400">{t("Shown to customers when they choose this person.")}</p>
        {state.fieldErrors?.description && <p className="text-sm text-red-700 dark:text-red-400">{t(state.fieldErrors.description[0])}</p>}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={v.active !== undefined ? v.active === "on" : defaults.active} />
        {t("Takes bookings")}
      </label>
      <SubmitButton pending={pending}>{defaults.id ? "Save changes" : "Add team member"}</SubmitButton>
    </form>
  );
}

/** Details, services offered and working hours in ONE form with ONE "Save changes" button at the bottom. */
export function StaffEditForm({ staffId, owner, defaults, levels, services, selected, initialHours, hoursNote }: {
  staffId: string; owner: boolean;
  defaults: { name: string; email: string; active: boolean; description: string; levelId: string };
  levels: { id: string; name: string }[];
  services: { id: string; name: string }[];
  selected: string[];
  initialHours: Record<string, string>; // keys like "h-1-0-start"
  hoursNote?: string;
}) {
  const t = useT();
  const [state, action, pending] = useActionState<FormState, FormData>(saveStaffPage, {});
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  // Kept in state so a failed save does not un-tick the boxes.
  const [ticked, setTicked] = useState<string[]>(selected);
  const toggle = (id: string) => setTicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  return (
    <form action={action} className="space-y-10" noValidate>
      <input type="hidden" name="staffId" value={staffId} />
      {owner && (
        <section aria-labelledby="details-h" className="space-y-4">
          <h2 id="details-h" className="text-xl font-semibold">{t("Details")}</h2>
          <Field label="Name" name="name" required maxLength={100} defaultValue={v.name ?? defaults.name} errors={e.name} />
          <Field label="Email (optional)" name="email" type="email" autoComplete="off" defaultValue={v.email ?? defaults.email}
            hint="Used for their own login later. Never shown to customers." errors={e.email} />
          {levels.length > 0 && (
            <div className="space-y-1">
              <label htmlFor="levelId" className="block text-sm font-medium">{t("Level")}</label>
              <select id="levelId" name="levelId" defaultValue={v.levelId ?? defaults.levelId}
                className="block w-full rounded-md border border-neutral-400 bg-transparent px-3 py-2 text-base">
                <option value="">{t("No level (standard prices)")}</option>
                {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
          )}
          <div className="space-y-1">
            <label htmlFor="description" className="block text-sm font-medium">{t("About (optional)")}</label>
            <textarea id="description" name="description" rows={3} maxLength={300} defaultValue={v.description ?? defaults.description}
              aria-describedby="description-hint"
              className="block w-full rounded-md border border-neutral-400 bg-transparent px-3 py-2 text-base" />
            <p id="description-hint" className="text-sm text-neutral-600 dark:text-neutral-400">{t("Shown to customers when they choose this person.")}</p>
            {e.description && <p className="text-sm text-red-700 dark:text-red-400">{t(e.description[0])}</p>}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="active" defaultChecked={v.active !== undefined ? v.active === "on" : defaults.active} />
            {t("Takes bookings")}
          </label>
        </section>
      )}

      {owner && (
        <section aria-labelledby="services-h" className="space-y-4">
          <h2 id="services-h" className="text-xl font-semibold">{t("Services offered")}</h2>
          {services.length ? (
            <fieldset className="space-y-2">
              <legend className="sr-only">{t("Services offered")}</legend>
              {services.map((s) => (
                <label key={s.id} className="flex min-h-11 items-center gap-2">
                  <input type="checkbox" name="service" value={s.id} checked={ticked.includes(s.id)} onChange={() => toggle(s.id)} /> {s.name}
                </label>
              ))}
            </fieldset>
          ) : <p>{t("Add a service first, then choose which ones this person offers.")}</p>}
        </section>
      )}

      <section aria-labelledby="hours-h" className="space-y-4">
        <h2 id="hours-h" className="text-xl font-semibold">{t("Working hours")}</h2>
        {hoursNote && <p role="status" className="rounded-md border border-amber-700 p-3 text-sm">{t(hoursNote)}</p>}
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          {t("Times are UK time, 24-hour clock. Leave a day blank if closed. Use the second row for a split day, such as after a lunch break.")}
        </p>
        {WEEKDAYS.map((day, i) => {
          const wd = i + 1;
          const err = e[`day-${wd}`]?.[0];
          return (
            <fieldset key={day} className="rounded-md border border-neutral-300 p-3 dark:border-neutral-700">
              <legend className="px-1 text-sm font-medium">{t(day)}</legend>
              {Array.from({ length: RANGES_PER_DAY }, (_, n) => (
                <div key={n} className="mb-2 flex items-center gap-2 last:mb-0">
                  <TimeSelect id={`h-${wd}-${n}-start`} name={`h-${wd}-${n}-start`} label={t("{day} range {n} start", { day: t(day), n: n + 1 })}
                    defaultValue={initialHours[`h-${wd}-${n}-start`] ?? ""} invalid={!!err} describedBy={err ? `day-${wd}-error` : undefined} />
                  <span aria-hidden="true">{t("to")}</span>
                  <TimeSelect id={`h-${wd}-${n}-end`} name={`h-${wd}-${n}-end`} label={t("{day} range {n} end", { day: t(day), n: n + 1 })}
                    defaultValue={initialHours[`h-${wd}-${n}-end`] ?? ""} />
                </div>
              ))}
              {err && <p id={`day-${wd}-error`} className="mt-1 text-sm text-red-700 dark:text-red-400">{t(err)}</p>}
            </fieldset>
          );
        })}
      </section>

      <div className="space-y-3">
        <FormError message={state.error} />
        <Message text={state.message} />
        <SubmitButton pending={pending}>Save changes</SubmitButton>
      </div>
    </form>
  );
}

export function TimeOffForm({ staffId }: { staffId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addTimeOff, {});
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormError message={state.error} />
      <Message text={state.message} />
      <input type="hidden" name="staffId" value={staffId} />
      <div className="grid grid-cols-2 gap-4">
        <Field label="First day off" name="startDate" type="date" required defaultValue={v.startDate} errors={e.startDate} />
        <Field label="Last day off" name="endDate" type="date" required defaultValue={v.endDate} errors={e.endDate} />
      </div>
      <Field label="Reason (optional)" name="reason" maxLength={200} defaultValue={v.reason} errors={e.reason} />
      <SubmitButton pending={pending}>Add days off</SubmitButton>
    </form>
  );
}
