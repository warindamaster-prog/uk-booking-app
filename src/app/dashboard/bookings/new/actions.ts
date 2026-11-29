"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { requireBusiness } from "@/lib/auth";
import { byteaParam, deriveCancelToken } from "@/lib/booking/token";
import { zodState, type FormState } from "@/lib/form";
import { notifyConfig } from "@/lib/notifications/service";
import { createMailers } from "@/lib/notifications/resend";
import { sendNotification } from "@/lib/notifications/send";
import { bookingTokenSecret } from "@/lib/server-env";
import { createAdminClient } from "@/lib/supabase/admin";
import { hhmmToMinutes, isValidLocalTime, zonedToUtc } from "@/lib/time";
import { isTooFarPast, manualBookingSchema } from "@/lib/validation/manual-booking";

const GENERIC = "Something went wrong. Please try again.";

export async function addManualBooking(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, business, role, user } = await requireBusiness();
  const raw = Object.fromEntries(["serviceId", "staffId", "date", "time", "name", "phone", "email"].map((k) => [k, String(formData.get(k) ?? "")]));
  const parsed = manualBookingSchema.safeParse(raw);
  if (!parsed.success) return zodState(parsed.error, raw);
  const input = parsed.data;

  // The staff row is RLS-filtered. A team member may only add bookings for themselves.
  const { data: staff } = await supabase.from("staff").select("id, level_id, user_id, active, name")
    .eq("id", input.staffId).eq("business_id", business.id).is("deleted_at", null).maybeSingle();
  if (!staff || !staff.active) return { error: "Choose a team member who takes bookings.", values: raw };
  if (role !== "owner" && staff.user_id !== user.id) return { error: "You can only add bookings for yourself.", values: raw };

  const db = createAdminClient(); // from here every query is scoped by business_id by hand
  const [{ data: svc }, { data: link }] = await Promise.all([
    db.from("services").select("id, name, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_pence")
      .eq("id", input.serviceId).eq("business_id", business.id).eq("active", true).maybeSingle(),
    db.from("staff_services").select("service_id").eq("business_id", business.id).eq("staff_id", staff.id).eq("service_id", input.serviceId).maybeSingle(),
  ]);
  if (!svc) return { error: "Choose a service that is switched on.", values: raw };
  if (!link) return { error: `${staff.name} doesn't offer ${svc.name}. Choose someone else or another service.`, values: raw };

  let price = svc.price_pence;
  if (staff.level_id) {
    const { data: lp } = await db.from("service_level_prices").select("price_pence").eq("business_id", business.id).eq("service_id", svc.id).eq("level_id", staff.level_id).maybeSingle();
    if (lp) price = lp.price_pence;
  }

  const minutes = hhmmToMinutes(input.time)!;
  if (!isValidLocalTime(input.date, minutes, business.timezone)) return { fieldErrors: { time: ["That time doesn't exist on that day (the clocks change). Choose another."] }, values: raw };
  const start = zonedToUtc(input.date, minutes, business.timezone);
  if (isTooFarPast(start)) return { fieldErrors: { date: ["Choose a time that isn't more than 12 hours ago."] }, values: raw };
  const end = new Date(start.getTime() + svc.duration_minutes * 60_000);

  // The customer: reuse the one with the same email, otherwise add a new one (a walk-in often has no email).
  let customerId: string | null = null;
  if (input.email) {
    const { data: existing } = await db.from("customers").select("id").eq("business_id", business.id).eq("email", input.email).maybeSingle();
    customerId = existing?.id ?? null;
  }
  if (!customerId) {
    const { data: created, error: cErr } = await db.from("customers").insert({ business_id: business.id, name: input.name, email: input.email, phone: input.phone }).select("id").single();
    if (cErr || !created) { console.error("manual booking: customer", cErr?.message); return { error: GENERIC, values: raw }; }
    customerId = created.id;
  }

  const id = randomUUID();
  const token = deriveCancelToken(bookingTokenSecret(), id);
  const { error } = await db.from("bookings").insert({
    id, business_id: business.id, staff_id: staff.id, service_id: svc.id, customer_id: customerId, starts_at: start.toISOString(), ends_at: end.toISOString(),
    buffer_before_minutes: svc.buffer_before_minutes, buffer_after_minutes: svc.buffer_after_minutes, status: "confirmed", service_name: svc.name,
    duration_minutes: svc.duration_minutes, price_pence: price, deposit_pence: 0, deposit_status: "none", cancel_token_hash: byteaParam(token.hashHex),
  });
  if (error) {
    // 23P01 = the "no two live bookings overlap for one person" rule
    if (error.code === "23P01") return { error: `${staff.name} already has a booking at that time. Choose another time.`, values: raw };
    console.error("manual booking failed", error.code, error.message);
    return { error: GENERIC, values: raw };
  }

  // A customer with an email gets the normal confirmation (with a link to cancel). The owner does not need an email about their own entry.
  if (input.email) {
    after(async () => {
      try { await sendNotification(createAdminClient(), createMailers(), notifyConfig(), { bookingId: id, kind: "confirmation", recipient: "customer" }); }
      catch (e) { console.error("manual booking confirmation failed", e instanceof Error ? e.message : e); }
    });
  }
  revalidatePath("/dashboard/bookings");
  revalidatePath("/dashboard/calendar");
  revalidatePath("/dashboard");
  redirect(`/dashboard/bookings/${id}`);
}
