import { BackLink } from "@/components/back-link";
import type { Metadata } from "next";
import { requireBusiness } from "@/lib/auth";
import { getLocale, getT } from "@/lib/i18n/server";
import { intlLocale } from "@/lib/i18n/core";
import { formatDate, formatTime, todayYmd } from "@/lib/time";
import { BlockTimeForm } from "./form";
import { removeBlock } from "./actions";

export const metadata: Metadata = { title: "Block time" };

export default async function BlockTimePage() {
  const { supabase, business, role, user } = await requireBusiness();
  const t = await getT();
  const loc = intlLocale(await getLocale());
  const { data: staffRows } = await supabase.from("staff").select("id, name, user_id").eq("business_id", business.id).eq("active", true).is("deleted_at", null).order("sort_order").order("name");
  const people = (staffRows ?? []).filter((s) => role === "owner" || s.user_id === user.id);
  const nameOf = new Map(people.map((p) => [p.id, p.name]));
  const { data: off } = await supabase.from("time_off").select("id, staff_id, starts_at, ends_at, reason")
    .eq("business_id", business.id).gte("ends_at", new Date().toISOString()).order("starts_at").limit(50);
  const mine = (off ?? []).filter((o) => nameOf.has(o.staff_id));
  const tz = business.timezone;

  return (
    <main className="space-y-6">
      <BackLink href="/dashboard/bookings" label={t("← Bookings")} />
      <div>
        <h1 className="text-2xl font-semibold">{t("Block time")}</h1>
        <p className="mt-2 text-sm">{t("Close part of a day so nobody can book it online, for example when a customer phones to book, or for a break. You can remove it again below.")}</p>
      </div>
      {people.length ? <BlockTimeForm staff={people.map((p) => ({ id: p.id, name: p.name }))} today={todayYmd(tz)} /> : <p>{t("Add at least one team member who takes bookings first.")}</p>}
      {mine.length > 0 && (
        <section aria-labelledby="blocked-h" className="space-y-3">
          <h2 id="blocked-h" className="text-lg font-semibold">{t("Upcoming blocked time")}</h2>
          <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
            {mine.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 p-3">
                <div className="min-w-0 text-sm">
                  <p className="font-medium">{formatDate(o.starts_at, tz, loc)}, {formatTime(o.starts_at, tz, loc)} – {formatTime(o.ends_at, tz, loc)}</p>
                  <p className="text-stone-600">{people.length > 1 ? nameOf.get(o.staff_id) : ""}{people.length > 1 && o.reason ? " · " : ""}{o.reason}</p>
                </div>
                <form action={removeBlock}>
                  <input type="hidden" name="id" value={o.id} />
                  <button type="submit" className="min-h-11 rounded-lg px-3 text-sm underline">{t("Remove")}</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
