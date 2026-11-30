"use client";

import { useActionState, useState } from "react";
import { addBlock, getDayTimeline } from "./actions";
import { DayPicker } from "./day-picker";
import { Field, FormError, SubmitButton } from "@/components/ui";
import type { DayTimeline } from "@/lib/day-timeline";
import type { FormState } from "@/lib/form";
import { useT } from "@/lib/i18n/client";

const box = "block min-h-12 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base";

export function BlockTimeForm({ staff, today }: { staff: { id: string; name: string }[]; today: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<FormState, FormData>(addBlock, {});
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  const [staffId, setStaffId] = useState(v.staffId || staff[0].id);
  const [date, setDate] = useState(v.date || today);
  const [range, setRange] = useState<{ from: string; to: string }>({ from: v.start ?? "", to: v.end ?? "" });
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<DayTimeline | null>(null);
  const [failed, setFailed] = useState(false);

  // Opens the popup for this person and day and loads what is already in it. Called from handlers (a new date, a new person, the button).
  const show = (sid: string, d: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
    setOpen(true); setData(null); setFailed(false);
    getDayTimeline(sid, d).then((r) => (r ? setData(r) : setFailed(true))).catch(() => setFailed(true));
  };
  // After a successful save the form is emptied: forget the old range.
  const [lastMessage, setLastMessage] = useState<string | undefined>(undefined);
  if (state.message !== lastMessage) { setLastMessage(state.message); if (state.message) setRange({ from: "", to: "" }); }

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormError message={state.error} />
      {state.message && <p role="status" className="rounded-lg border border-[color:var(--brand-border,#dce5ca)] bg-[color:var(--brand-soft,#edf2e1)] p-3 text-sm">{t(state.message)}</p>}
      {staff.length > 1 ? (
        <div className="space-y-1">
          <label htmlFor="staffId" className="block text-sm font-medium">{t("Whose time")}</label>
          <select id="staffId" name="staffId" value={staffId} className={box}
            onChange={(ev) => { setStaffId(ev.target.value); setRange({ from: "", to: "" }); }}>
            {staff.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      ) : <input type="hidden" name="staffId" value={staffId} />}
      <Field label="Date" name="date" type="date" required value={date} errors={e.date}
        onChange={(ev) => { setDate(ev.target.value); setRange({ from: "", to: "" }); show(staffId, ev.target.value); }} />
      <input type="hidden" name="start" value={range.from} />
      <input type="hidden" name="end" value={range.to} />
      <div className="space-y-1">
        <span className="block text-sm font-medium">{t("Time")}</span>
        <button type="button" onClick={() => show(staffId, date)} className={`${box} text-left`}>
          {range.from && range.to ? `${range.from} – ${range.to}` : t("Choose on the calendar")}
        </button>
        {(e.start || e.end) && <p className="text-sm text-red-700">{t((e.start ?? e.end ?? [""])[0])}</p>}
      </div>
      <Field label="Note (optional)" name="reason" maxLength={200} autoComplete="off" defaultValue={v.reason} errors={e.reason} />
      <SubmitButton pending={pending}>Block this time</SubmitButton>
      {open && (
        <DayPicker data={data} failed={failed} from={range.from} to={range.to} onClose={() => setOpen(false)}
          onPick={(from, to) => { setRange({ from, to }); setOpen(false); }} />
      )}
    </form>
  );
}
