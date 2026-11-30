"use server";

import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/lib/auth";
import { zodState, type FormState } from "@/lib/form";
import { hhmmToMinutes, isValidLocalTime, zonedToUtc } from "@/lib/time";
import { blockTimeSchema } from "@/lib/validation/block-time";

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
