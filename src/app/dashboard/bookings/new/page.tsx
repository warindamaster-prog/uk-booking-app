import { BackLink } from "@/components/back-link";
import type { Metadata } from "next";
import { requireBusiness } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { minutesToHhmm, todayYmd, tzOffsetMinutes } from "@/lib/time";
import { ManualBookingForm } from "./form";

export const metadata: Metadata = { title: "Add booking" };

/** The next quarter hour, in the shop's own time (minutes since midnight). */
function nextQuarterHour(tz: string): number {
  const now = Date.now();
  const localMin = Math.floor(((now + tzOffsetMinutes(now, tz) * 60_000) / 60_000) % 1440);
  return Math.min(23 * 60 + 45, Math.ceil(localMin / 15) * 15);
}

export default async function NewBookingPage() {
  const { supabase, business, role, user } = await requireBusiness();
  const t = await getT();
  const [services, staff, links] = await Promise.all([
    supabase.from("services").select("id, name, duration_minutes").eq("business_id", business.id).eq("active", true).order("sort_order").order("name"),
    supabase.from("staff").select("id, name, user_id").eq("business_id", business.id).eq("active", true).is("deleted_at", null).order("sort_order").order("name"),
    supabase.from("staff_services").select("staff_id, service_id").eq("business_id", business.id),
  ]);
  const people = (staff.data ?? []).filter((s) => role === "owner" || s.user_id === user.id);
  const offered: Record<string, string[]> = {};
  for (const l of links.data ?? []) (offered[l.staff_id] ??= []).push(l.service_id);


  return (
    <main className="space-y-6">
      <BackLink href="/dashboard/bookings" label={t("← Bookings")} />
      <div>
        <h1 className="text-2xl font-semibold">{t("Add booking")}</h1>
        <p className="mt-2 text-sm">{t("For a walk-in, or someone who phoned or messaged you. The time is blocked straight away, so nobody can book it online. No deposit is taken online.")}</p>
      </div>
      {services.data?.length && people.length ? (
        <ManualBookingForm services={services.data} staff={people.map((p) => ({ id: p.id, name: p.name }))} offered={offered} today={todayYmd(business.timezone)} defaultTime={minutesToHhmm(nextQuarterHour(business.timezone))} />
      ) : (
        <p>{t("Add at least one service and one team member who takes bookings first.")}</p>
      )}
    </main>
  );
}
