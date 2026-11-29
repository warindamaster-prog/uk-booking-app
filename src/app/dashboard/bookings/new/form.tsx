"use client";

import { useActionState, useState } from "react";
import { addManualBooking } from "./actions";
import { Field, FormError, SubmitButton } from "@/components/ui";
import { TimeSelect } from "@/components/time-select";
import type { FormState } from "@/lib/form";
import { useT } from "@/lib/i18n/client";

const box = "block min-h-12 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base";

export function ManualBookingForm({ services, staff, offered, today, defaultTime }: {
  services: { id: string; name: string; duration_minutes: number }[];
  staff: { id: string; name: string }[];
  /** staff id -> the services that person offers */
  offered: Record<string, string[]>;
  today: string;
  defaultTime: string;
}) {
  const t = useT();
  const [state, action, pending] = useActionState<FormState, FormData>(addManualBooking, {});
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  const [serviceId, setServiceId] = useState(v.serviceId || services[0]?.id || "");
  const people = staff.filter((p) => (offered[p.id] ?? []).includes(serviceId));
  const [staffId, setStaffId] = useState(v.staffId || "");
  const staffShown = people.some((p) => p.id === staffId) ? staffId : people[0]?.id ?? "";

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormError message={state.error} />
      <div className="space-y-1">
        <label htmlFor="serviceId" className="block text-sm font-medium">{t("Service")}</label>
        <select id="serviceId" name="serviceId" value={serviceId} onChange={(ev) => setServiceId(ev.target.value)} className={box}>
          {services.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.duration_minutes} {t("min")})</option>)}
        </select>
      </div>
      <div className="space-y-1">
        <label htmlFor="staffId" className="block text-sm font-medium">{t("With")}</label>
        {people.length ? (
          <select id="staffId" name="staffId" value={staffShown} onChange={(ev) => setStaffId(ev.target.value)} className={box}>
            {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        ) : <p className="text-sm">{t("Nobody offers this service yet. Choose another service, or set it up on the Staff page.")}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date" name="date" type="date" required defaultValue={v.date || today} errors={e.date} />
        <div className="space-y-1">
          <span className="block text-sm font-medium">{t("Start time")}</span>
          <TimeSelect id="time" name="time" label={t("Start time")} defaultValue={v.time || defaultTime} invalid={!!e.time} />
          {e.time && <p className="text-sm text-red-700 dark:text-red-400">{t(e.time[0])}</p>}
        </div>
      </div>
      <Field label="Customer's name" name="name" required maxLength={100} autoComplete="off" defaultValue={v.name} errors={e.name} />
      <Field label="Phone (optional)" name="phone" type="tel" autoComplete="off" defaultValue={v.phone} errors={e.phone} />
      <Field label="Email (optional)" name="email" type="email" autoComplete="off" defaultValue={v.email} errors={e.email}
        hint="If you add an email, we send them a booking confirmation with a link to cancel." />
      <SubmitButton pending={pending}>Add booking</SubmitButton>
    </form>
  );
}
