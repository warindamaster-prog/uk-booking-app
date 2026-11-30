"use server";

import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/lib/auth";
import { zodState, type FormState } from "@/lib/form";
import { hhmmToMinutes, isValidLocalTime, zonedToUtc } from "@/lib/time";
import { blockTimeSchema } from "@/lib/validation/block-time";
import { fetchBookings, LIVE_STATUSES } from "@/lib/dashboard/bookings";
import { minutesOnDay, type DayTimeline } from "@/lib/day-timeline";
import { isoWeekday } from "@/lib/schedule";
import { addDaysYmd, formatTime, isValidYmd } from "@/lib/time";
import { uuid } from "@/lib/validation/catalog";

const GENERIC = "Something went wrong. Please try again.";

export async function addBlock(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, business, role, user } = await requireBusiness();
  const raw = Object.fromEntries(["staffId", "date", "start", "end", "reason"].map((k) => [k, String(formData.get(k) ?? "")]));
  const parsed = blockTimeSchema.safeParse(raw);
  if (!parsed.success) return zodState(parsed.error, raw);
  const d = parsed.data;

  // RLS-filtered: a team member can only see (and block) their own row.
  const { data: staff } = await supabase.from("staff").select("id, user_id").eq("id", d.staffId).eq("business_id", business.id).is("deleted_at", null).maybeSingle();
  if (!staff) return { error: GENERIC, values: raw };
  if (role !== "owner" && staff.user_id !== user.id) return { error: "You can only block your own time.", values: raw };

  const s = hhmmToMinutes(d.start)!;
  const e = hhmmToMinutes(d.end)!;
  if (!isValidLocalTime(d.date, s, business.timezone) || !isValidLocalTime(d.date, e, business.timezone)) {
    return { error: "That time doesn't exist on that day (the clocks change). Choose another.", values: raw };
  }
  // Blocked time may not cover a booking that is already there: move or cancel the booking first.
  const startUtc = zonedToUtc(d.date, s, business.timezone);
  const endUtc = zonedToUtc(d.date, e, business.timezone);
  const { data: clash } = await supabase.from("bookings").select("starts_at, ends_at").eq("business_id", business.id).eq("staff_id", staff.id)
    .in("status", [...LIVE_STATUSES]).lt("starts_at", endUtc.toISOString()).gt("ends_at", startUtc.toISOString()).order("starts_at").limit(1);
  if (clash?.length) {
    return { error: `That time already has a booking (${formatTime(clash[0].starts_at, business.timezone)} to ${formatTime(clash[0].ends_at, business.timezone)}). Choose a time without a booking, or move or cancel the booking first.`, values: raw };
  }
  const { error } = await supabase.from("time_off").insert({
    business_id: business.id, staff_id: staff.id,
    starts_at: zonedToUtc(d.date, s, business.timezone).toISOString(),
    ends_at: zonedToUtc(d.date, e, business.timezone).toISOString(),
    reason: d.reason,
  });
  if (error) return { error: GENERIC, values: raw };
  revalidatePath("/dashboard/bookings/block");
  revalidatePath("/dashboard/calendar");
  revalidatePath("/dashboard");
  return { message: "Time blocked. Nobody can book it online.", values: { staffId: d.staffId, date: d.date, start: "", end: "", reason: "" } };
}

export async function removeBlock(formData: FormData): Promise<void> {
  const { supabase, business } = await requireBusiness();
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  await supabase.from("time_off").delete().eq("id", id).eq("business_id", business.id);
  revalidatePath("/dashboard/bookings/block");
  revalidatePath("/dashboard/calendar");
  revalidatePath("/dashboard");
}

/** What is already in one person's day: their working hours, bookings and blocked time. Read-only; RLS limits what the caller can see. */
export async function getDayTimeline(staffIdRaw: string, date: string): Promise<DayTimeline | null> {
  const { supabase, business } = await requireBusiness();
  const staffId = uuid.safeParse(staffIdRaw);
  if (!staffId.success || !isValidYmd(date)) return null;
  const tz = business.timezone;
  const from = zonedToUtc(date, 0, tz);
  const to = zonedToUtc(addDaysYmd(date, 1), 0, tz);
  const [wh, off, { rows }] = await Promise.all([
    supabase.from("working_hours").select("start_minute, end_minute").eq("staff_id", staffId.data).eq("weekday", isoWeekday(date)).order("start_minute"),
    supabase.from("time_off").select("starts_at, ends_at, reason").eq("business_id", business.id).eq("staff_id", staffId.data)
      .lt("starts_at", to.toISOString()).gt("ends_at", from.toISOString()),
    fetchBookings(supabase, business.id, { startsFrom: from, startsBefore: to, staffId: staffId.data, statuses: LIVE_STATUSES }),
  ]);
  return {
    working: (wh.data ?? []).map((h) => ({ start: h.start_minute, end: h.end_minute })),
    blocks: (off.data ?? []).map((o) => ({ start: minutesOnDay(o.starts_at, date, tz), end: minutesOnDay(o.ends_at, date, tz), label: o.reason ?? undefined })),
    bookings: rows.map((b) => ({ start: minutesOnDay(b.starts_at, date, tz), end: minutesOnDay(b.ends_at, date, tz), label: `${b.customer?.name ?? ""} · ${b.service_name}` })),
  };
}
