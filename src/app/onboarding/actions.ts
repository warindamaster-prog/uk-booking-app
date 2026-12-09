"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { alertNewShop } from "@/lib/new-shop-alert";
import { promoEmailKey, trialDaysForCode } from "@/lib/promo-codes";
import { requireUser } from "@/lib/auth";
import { noTrialMode } from "@/lib/billing";
import { TERMS_UPDATED } from "@/lib/terms";
import { smsPacksEnabled } from "@/lib/sms-switch";
import { threeYearEnabled } from "@/lib/three-year-switch";
import { createAdminClient } from "@/lib/supabase/admin";
import { zodState, type FormState } from "@/lib/form";
import {
  LOGO_MAX_BYTES, LOGO_TYPES, onboardingSchema, sniffLogoType,
} from "@/lib/validation/business";

export async function createBusiness(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();

  const raw = {
    name: String(formData.get("name") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    ownerName: String(formData.get("ownerName") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    seats: String(formData.get("seats") ?? ""),
    interval: String(formData.get("interval") ?? ""),
    promoCode: String(formData.get("promoCode") ?? ""),
    smsPacks: smsPacksEnabled() && formData.get("smsOn") === "on" ? String(formData.get("smsPacks") ?? "1") : "0",
  };
  const agreed = formData.get("agree") === "on";
  const parsed = onboardingSchema.safeParse(raw);
  if (!parsed.success) return zodState(parsed.error, { ...raw, smsOn: formData.get("smsOn") === "on" ? "on" : "", agree: agreed ? "on" : "" });
  if (!agreed) return { fieldErrors: { agree: ["Please accept the Terms of Service and the Privacy notice to continue."] }, values: { ...raw, smsOn: formData.get("smsOn") === "on" ? "on" : "", agree: "" } };
  if (parsed.data.interval === "three_year" && !threeYearEnabled()) {
    return { fieldErrors: { interval: ["Choose a plan"] }, values: raw }; // the plan is not on sale yet
  }

  // A promotion code gives a longer free trial. An unknown or expired code is refused now, before anything is created.
  const promo = parsed.data.promoCode ? trialDaysForCode(parsed.data.promoCode) : null;
  if (parsed.data.promoCode && !promo) return { fieldErrors: { promoCode: ["That code isn't valid or has expired."] }, values: raw };
  if (promo?.plan && promo.plan !== parsed.data.interval) return { fieldErrors: { promoCode: [`This code is for the ${promo.plan === "year" ? "yearly" : promo.plan === "month" ? "monthly" : "3-year"} plan. Choose that plan to use it.`] }, values: raw };

  // Optional logo. A logo that is too big or not a real image must never stop the shop being created: it is skipped, and the shop is told
  // (?logo=failed) to add it later in Settings > Booking page.
  let logoFailed = false;
  let logo: { bytes: Uint8Array; type: keyof typeof LOGO_TYPES } | null = null;
  const file = formData.get("logo");
  if (file instanceof File && file.size > 0) {
    if (file.size > LOGO_MAX_BYTES) {
      logoFailed = true;
    } else {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const type = sniffLogoType(bytes);
      if (type) logo = { bytes, type }; else logoFailed = true;
    }
  }

  // A promotion code can be used once per email address (the sign-in address and the contact address are both checked). The addresses are
  // recorded before the shop is made; if making the shop fails, the record is taken back so the code is not lost.
  const promoEmails = promo ? [...new Set([user.email, parsed.data.email].filter((x): x is string => !!x).map(promoEmailKey))] : [];
  if (promo) {
    const { error: usedError } = await createAdminClient().from("promo_redemptions").insert(promoEmails.map((email) => ({ email, code: promo.code })));
    if (usedError) {
      if (usedError.code === "23505") return { fieldErrors: { promoCode: ["This email address has already used a promotion code."] }, values: raw };
      console.error("could not record the promotion code", usedError.message);
      return { error: "Something went wrong creating your business. Please try again.", values: raw };
    }
  }
  const takeBackPromo = async () => {
    if (promoEmails.length) await createAdminClient().from("promo_redemptions").delete().in("email", promoEmails).is("business_id", null);
  };

  const { data: businessId, error } = await supabase.rpc("create_business", {
    p_name: parsed.data.name,
    p_slug: parsed.data.slug,
    p_owner_name: parsed.data.ownerName,
    p_email: parsed.data.email,
    p_phone: parsed.data.phone,
    p_seats: parsed.data.seats,
    p_interval: parsed.data.interval,
    p_sms_packs: parsed.data.smsPacks,
  });
  if (error) {
    await takeBackPromo();
    if (error.code === "23505") {
      return { fieldErrors: { slug: ["That web address is taken. Try another."] }, values: raw };
    }
    if (error.code === "P0001") redirect("/dashboard");
    return { error: "Something went wrong creating your business. Please try again.", values: raw };
  }

  if (promoEmails.length) {
    const { error: linkError } = await createAdminClient().from("promo_redemptions").update({ business_id: businessId }).in("email", promoEmails).is("business_id", null);
    if (linkError) console.error("could not link the promotion code record to the shop", linkError.message);
  }

  // Remember that the owner accepted the Terms and Privacy notice, and when (server only; the shop cannot change it).
  const { error: termsError } = await createAdminClient().from("businesses")
    .update({ terms_accepted_at: new Date().toISOString(), terms_version: TERMS_UPDATED }).eq("id", businessId);
  if (termsError) console.error("could not record the terms acceptance", termsError.message);

  // Tell us a new shop has signed up (after the response; a failure here never affects the shop).
  after(() => alertNewShop({ name: parsed.data.name, slug: parsed.data.slug, ownerName: parsed.data.ownerName, email: parsed.data.email, phone: parsed.data.phone, seats: parsed.data.seats, interval: parsed.data.interval, promoCode: promo ? `${promo.code} (${promo.days} days)` : undefined }));

  // Whether working alone or with a team, the owner's team-member row is made ready now (active, open 08:00-17:00 every day), so the booking page works
  // as soon as a service is added. Failure here never stops the shop being created; it can be set on the Staff page.
  await prepareOwner(String(businessId));

  if (logo) {
    const path = `${businessId}/logo-${crypto.randomUUID()}.${LOGO_TYPES[logo.type]}`;
    const up = await supabase.storage.from("logos").upload(path, logo.bytes, {
      contentType: logo.type, cacheControl: "31536000",
    });
    if (up.error) {
      logoFailed = true;
    } else {
      const upd = await supabase.from("businesses").update({ logo_path: path }).eq("id", businessId);
      if (upd.error) logoFailed = true;
    }
  }
  if (promo && !noTrialMode()) {
    const ends = new Date(Date.now() + promo.days * 86_400_000).toISOString();
    const { error: promoError } = await createAdminClient().from("business_billing").update({ trial_ends_at: ends }).eq("business_id", businessId);
    if (promoError) console.error("could not apply the promotion code to the trial", promoError.message);
  }
  if (noTrialMode()) {
    // Testing without a free trial: the trial ends now, so the booking page stays closed until they subscribe.
    const { error: trialError } = await createAdminClient().from("business_billing").update({ trial_ends_at: new Date().toISOString() }).eq("business_id", businessId);
    if (trialError) console.error("could not end the trial for a new business", trialError.message);
    redirect(logoFailed ? "/dashboard/billing?welcome=1&logo=failed" : "/dashboard/billing?welcome=1");
  }
  redirect(logoFailed ? "/dashboard?logo=failed" : "/dashboard");
}

async function prepareOwner(businessId: string): Promise<void> {
  try {
    const db = createAdminClient();
    const { data: me } = await db.from("staff").select("id").eq("business_id", businessId).not("user_id", "is", null).is("deleted_at", null).maybeSingle();
    if (!me) return;
    await db.from("staff").update({ active: true }).eq("id", me.id);
    const rows = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({ business_id: businessId, staff_id: me.id, weekday, start_minute: 480, end_minute: 1020 }));
    await db.from("working_hours").insert(rows);
  } catch (e) {
    console.error("could not prepare the owner's staff row", e);
  }
}

export type PromoCheck =
  | { status: "none" }
  | { status: "invalid" }
  | { status: "plan"; plan: "month" | "year" | "three_year" }
  | { status: "ok"; days: number };

/** Tells the sign-up form what a typed promotion code gives (checked here, so the list of codes never reaches the browser). */
export async function checkPromoCode(code: string, interval: string): Promise<PromoCheck> {
  await requireUser();
  const typed = String(code ?? "").trim().slice(0, 40);
  if (!typed) return { status: "none" };
  const promo = trialDaysForCode(typed);
  if (!promo) return { status: "invalid" };
  if (promo.plan && promo.plan !== interval) return { status: "plan", plan: promo.plan };
  return { status: "ok", days: promo.days };
}
