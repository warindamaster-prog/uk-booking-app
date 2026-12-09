import { DEFAULT_LOGO_FULL } from "@/lib/default-logo";
import { shopColorsEnabled } from "@/lib/theme";
import { shopHoursEnabled, shopPageEnabled } from "@/lib/shop-page-switch";
import { openingTimes, type OpeningDay } from "@/lib/opening-hours";
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { dayBounds, type AvailabilityQuery, type StaffDay } from "@/lib/availability";
import { billingEnabled, bookingsOpen } from "@/lib/billing";
import { addDaysYmd } from "@/lib/time";
import { parseChoice, priceFor, selectStaff, type StaffInfo } from "./choices";
import { escapeLike, findDuplicate, type DuplicateFound } from "./duplicates";
import { blockedInterval, isLive, type LiveBookingRow } from "./slots";

// Everything here uses the service-role client, which bypasses RLS. Every query is
// therefore scoped by business_id explicitly, and only public-safe columns are returned.

export type PublicBusiness = {
  id: string; name: string; slug: string; timezone: string; logo_path: string | null;
  slot_interval_minutes: number; min_notice_minutes: number; max_advance_days: number;
  privacy_notice_url: string | null; stripe_charges_enabled: boolean; stripe_account_id: string | null; cancellation_window_hours: number;
  deposit_policy: string | null; deposit_refundable: boolean;
  /** The shop's colour name (only read while SHOP_COLORS_ENABLED). */
  accent_color?: string | null;
  /** The shop's front page texts (only read while SHOP_PAGE_ENABLED). */
  about?: string | null; address?: string | null; additional_info?: string | null; shop_page_show?: string[];
  /** Opening times typed in by the shop; null = use the team's working hours (only read while SHOP_HOURS_ENABLED). */
  shop_hours?: unknown;
  billing_status: string; trial_ends_at: string;
  /** Only set when the owner allows customers to see them (Settings). */
  contact: { email: string | null; phone: string | null } | null;
};

export type PublicService = {
  id: string; name: string; description: string | null; duration_minutes: number;
  buffer_before_minutes: number; buffer_after_minutes: number; price_pence: number; deposit_pence: number;
};

/** A service as listed to customers: `from_pence` is the lowest price any available person charges. */
export type ListedService = PublicService & { from_pence: number; price_varies: boolean };

export const acceptsBookings = (b: Pick<PublicBusiness, "billing_status" | "trial_ends_at">, now: Date = new Date()) =>
  bookingsOpen({ status: b.billing_status, trial_ends_at: b.trial_ends_at }, { now, billingEnabled: billingEnabled() });

export async function getBusinessBySlug(slug: string): Promise<PublicBusiness | null> {
  const db = createAdminClient();
  const cols: string = `id, name, slug, timezone, logo_path, slot_interval_minutes, min_notice_minutes, max_advance_days, privacy_notice_url, stripe_charges_enabled, stripe_account_id, cancellation_window_hours, deposit_policy, deposit_refundable, email, phone, show_contact_to_customers${shopColorsEnabled() ? ", accent_color" : ""}${shopPageEnabled() ? ", about, address, additional_info, shop_page_show" : ""}${shopPageEnabled() && shopHoursEnabled() ? ", shop_hours" : ""}`;
  // The column list is built at run time (accent_color only once its migration is live), so supabase-js cannot type it: describe the row here.
  type Row = Omit<PublicBusiness, "billing_status" | "trial_ends_at" | "contact"> & { email: string | null; phone: string | null; show_contact_to_customers: boolean };
  const { data } = (await db.from("businesses").select(cols).eq("slug", slug).maybeSingle()) as unknown as { data: Row | null };
  if (!data) return null;
  const { data: billing } = await db.from("business_billing").select("status, trial_ends_at").eq("business_id", data.id).maybeSingle();
  // No billing row means something is wrong: keep the page closed rather than open.
  const { email, phone, show_contact_to_customers, ...rest } = data;
  return {
    ...rest,
    billing_status: billing?.status ?? "unpaid", trial_ends_at: billing?.trial_ends_at ?? new Date(0).toISOString(),
    contact: show_contact_to_customers ? { email, phone } : null,
  } as PublicBusiness;
}

export function logoUrl(path: string | null): string | null {
  if (!path) return null;
  return createAdminClient().storage.from("logos").getPublicUrl(path).data.publicUrl;
}

/** The logo for a shop's public pages: its own, or the full Get It Book logo when it has not added one. */
export function shopLogo(path: string | null): string {
  return logoUrl(path) ?? DEFAULT_LOGO_FULL;
}

export type ShopPhoto = { id: string; url: string };

export function shopPhotoUrl(path: string): string {
  return createAdminClient().storage.from("shop-photos").getPublicUrl(path).data.publicUrl;
}

/** The shop's photos in order; the first is the cover. */
export async function listShopPhotos(businessId: string): Promise<ShopPhoto[]> {
  const { data } = await createAdminClient().from("shop_photos").select("id, path").eq("business_id", businessId).order("sort_order").order("created_at");
  return (data ?? []).map((p) => ({ id: p.id as string, url: shopPhotoUrl(p.path as string) }));
}

/** Opening times, worked out from the working hours of the active team. */
export async function listOpeningTimes(businessId: string): Promise<OpeningDay[]> {
  const db = createAdminClient();
  const { data: staff } = await db.from("staff").select("id").eq("business_id", businessId).eq("active", true);
  const ids = (staff ?? []).map((s) => s.id as string);
  if (!ids.length) return openingTimes([]);
  const { data } = await db.from("working_hours").select("weekday, start_minute, end_minute").eq("business_id", businessId).in("staff_id", ids);
  return openingTimes((data ?? []) as { weekday: number; start_minute: number; end_minute: number }[]);
}

/** Active services that at least one active staff member offers, with the lowest price on offer. */
export async function listBookableServices(businessId: string): Promise<ListedService[]> {
  const db = createAdminClient();
  const [services, links, staff, prices] = await Promise.all([
    db.from("services").select("id, name, description, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_pence, deposit_pence")
      .eq("business_id", businessId).eq("active", true).order("sort_order").order("name"),
    db.from("staff_services").select("service_id, staff_id").eq("business_id", businessId),
    db.from("staff").select("id, level_id").eq("business_id", businessId).eq("active", true),
    db.from("service_level_prices").select("service_id, level_id, price_pence").eq("business_id", businessId),
  ]);
  const levelOf = new Map((staff.data ?? []).map((s) => [s.id, s.level_id as string | null]));
  const override = new Map((prices.data ?? []).map((p) => [`${p.service_id}:${p.level_id}`, p.price_pence as number]));

  return ((services.data ?? []) as PublicService[]).flatMap((svc) => {
    const offered = (links.data ?? []).filter((l) => l.service_id === svc.id && levelOf.has(l.staff_id));
    if (!offered.length) return [];
    const each = offered.map((l) => {
      const level = levelOf.get(l.staff_id);
      return (level ? override.get(`${svc.id}:${level}`) : undefined) ?? svc.price_pence;
    });
    return [{ ...svc, from_pence: Math.min(...each), price_varies: new Set(each).size > 1 }];
  });
}

export type BookingContext = {
  service: PublicService;
  /** Everyone who offers this service (active), with their level and price for it. */
  staffOptions: StaffInfo[];
  /** The people matching the customer's choice. */
  chosen: StaffInfo[];
  /** The single price for the choice, or null if it mixes prices (customer must choose more precisely). */
  price_pence: number | null;
  /** Ready for computeSlots / findAvailableDates (add `date` for the former). */
  base: Omit<AvailabilityQuery, "date">;
};

/**
 * Loads everything the availability engine needs for `days` days from `fromYmd`.
 * `staffChoice` is "any", a staff id, "level:<id>" or "level:none".
 * Returns null if the service isn't bookable or nobody matches the choice.
 */
export type LoaderBusiness = Pick<PublicBusiness, "id" | "timezone" | "slot_interval_minutes" | "min_notice_minutes" | "max_advance_days">;

export type LoadOptions = {
  /** Defaults to the service-role client. The dashboard passes the signed-in user's client (RLS applies). */
  db?: ReturnType<typeof createAdminClient>;
  /** Leave this booking out of the busy times (used when moving it). */
  excludeBookingId?: string;
  /** The business may override customer-facing limits. */
  minNoticeMinutes?: number;
  maxAdvanceDays?: number;
  /** An existing booking may be for a service that has since been hidden. */
  allowInactiveService?: boolean;
};

export async function loadBookingContext(
  business: LoaderBusiness, serviceId: string, staffChoice: string,
  fromYmd: string, days: number, now: Date = new Date(), opts: LoadOptions = {},
): Promise<BookingContext | null> {
  const db = opts.db ?? createAdminClient();
  let serviceQuery = db.from("services")
    .select("id, name, description, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_pence, deposit_pence")
    .eq("id", serviceId).eq("business_id", business.id);
  if (!opts.allowInactiveService) serviceQuery = serviceQuery.eq("active", true);
  const { data: service } = await serviceQuery.maybeSingle();
  if (!service) return null;
  const svc = service as PublicService;

  const { data: links } = await db.from("staff_services").select("staff_id").eq("business_id", business.id).eq("service_id", serviceId);
  const offeredBy = (links ?? []).map((l) => l.staff_id);
  if (!offeredBy.length) return null;

  const [staffRes, levelsRes, pricesRes] = await Promise.all([
    db.from("staff").select("id, name, level_id, description").eq("business_id", business.id).eq("active", true)
      .in("id", offeredBy).order("sort_order").order("name"),
    db.from("staff_levels").select("id, name").eq("business_id", business.id),
    db.from("service_level_prices").select("level_id, price_pence").eq("business_id", business.id).eq("service_id", serviceId),
  ]);
  const levelName = new Map((levelsRes.data ?? []).map((l) => [l.id, l.name as string]));
  const levelPrice = new Map((pricesRes.data ?? []).map((p) => [p.level_id, p.price_pence as number]));

  const staffOptions: StaffInfo[] = (staffRes.data ?? []).map((s) => ({
    id: s.id, name: s.name, level_id: s.level_id, description: s.description,
    level_name: s.level_id ? levelName.get(s.level_id) ?? null : null,
    price_pence: (s.level_id ? levelPrice.get(s.level_id) : undefined) ?? svc.price_pence,
  }));
  const chosen = selectStaff(staffOptions, parseChoice(staffChoice));
  if (!chosen.length) return null;
  const ids = chosen.map((s) => s.id);

  // Fetch a day of margin either side so buffers and overnight times are never missed.
  const from = new Date(dayBounds(fromYmd, business.timezone).start.getTime() - 86_400_000).toISOString();
  const to = new Date(dayBounds(addDaysYmd(fromYmd, days), business.timezone).start.getTime() + 86_400_000).toISOString();

  let bookingsQuery = db.from("bookings").select("staff_id, starts_at, ends_at, buffer_before_minutes, buffer_after_minutes, status, hold_expires_at")
      .eq("business_id", business.id).in("staff_id", ids).in("status", ["pending_payment", "confirmed", "completed", "no_show"])
      .lt("starts_at", to).gt("ends_at", from);
  if (opts.excludeBookingId) bookingsQuery = bookingsQuery.neq("id", opts.excludeBookingId);

  const [hours, off, bookings] = await Promise.all([
    db.from("working_hours").select("staff_id, weekday, start_minute, end_minute").eq("business_id", business.id).in("staff_id", ids),
    db.from("time_off").select("staff_id, starts_at, ends_at").eq("business_id", business.id).in("staff_id", ids).lt("starts_at", to).gt("ends_at", from),
    bookingsQuery,
  ]);

  const staff: StaffDay[] = chosen.map((s) => ({
    id: s.id,
    workingHours: (hours.data ?? []).filter((h) => h.staff_id === s.id)
      .map((h) => ({ weekday: h.weekday, start: h.start_minute, end: h.end_minute })),
    timeOff: (off.data ?? []).filter((o) => o.staff_id === s.id).map((o) => ({ start: new Date(o.starts_at), end: new Date(o.ends_at) })),
    blocked: ((bookings.data ?? []) as LiveBookingRow[]).filter((b) => b.staff_id === s.id && isLive(b, now)).map(blockedInterval),
  }));

  return {
    service: svc, staffOptions, chosen, price_pence: priceFor(chosen),
    base: {
      tz: business.timezone, now,
      slotIntervalMinutes: business.slot_interval_minutes,
      minNoticeMinutes: opts.minNoticeMinutes ?? business.min_notice_minutes,
      maxAdvanceDays: opts.maxAdvanceDays ?? business.max_advance_days,
      service: { durationMinutes: svc.duration_minutes, bufferBeforeMinutes: svc.buffer_before_minutes, bufferAfterMinutes: svc.buffer_after_minutes },
      staff,
    },
  };
}

/**
 * Looks for an upcoming booking by someone with the same name and phone number at this business.
 * Uses the service-role client, so it only ever returns the minimal facts in DuplicateFound.
 */
export async function findUpcomingDuplicate(
  businessId: string, input: { name: string; phone: string; email: string }, now: Date = new Date(),
): Promise<DuplicateFound | null> {
  const db = createAdminClient();
  const name = input.name.replace(/\s+/g, " ").trim();
  const { data: customers } = await db.from("customers").select("id, name, email, phone")
    .eq("business_id", businessId).is("anonymised_at", null).ilike("name", escapeLike(name)).limit(20);
  if (!customers?.length) return null;

  const { data: bookings } = await db.from("bookings")
    .select("customer_id, service_name, starts_at, status, hold_expires_at")
    .eq("business_id", businessId).in("customer_id", customers.map((c) => c.id))
    .in("status", ["confirmed", "pending_payment"]).gt("starts_at", now.toISOString()).limit(50);
  const live = (bookings ?? []).filter((b) => isLive({ status: b.status, hold_expires_at: b.hold_expires_at }, now));
  return findDuplicate(input, customers, live);
}
