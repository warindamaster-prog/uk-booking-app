"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { reissueConfirmation } from "@/lib/auth-confirm";
import { isUnconfirmedError } from "@/lib/auth-email";
import { clientIp, limiterKey } from "@/lib/booking/token";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validation/auth";
import { zodState, type FormState } from "@/lib/form";

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const raw = { email: String(formData.get("email") ?? ""), password: String(formData.get("password") ?? "") };
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return zodState(parsed.error, { email: raw.email });

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error && isUnconfirmedError(error)) {
    // Right password, but the email was never confirmed. Say so, and send a fresh link (limited, like sign-up).
    const base = "Please confirm your email address first, then log in.";
    const tips = "Check your inbox, and your spam or promotions folder, for an email from Get It Book. The link works once and expires in an hour.";
    const db = createAdminClient();
    const h = await headers();
    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
    const hit = await db.rpc("rate_limit_hit", { p_key: limiterKey("signup-email", parsed.data.email, secret), p_window_seconds: 3600, p_limit: 5 });
    const hitIp = await db.rpc("rate_limit_hit", { p_key: limiterKey("signup-ip", clientIp((n) => h.get(n)), secret), p_window_seconds: 3600, p_limit: 10 });
    if (!hit.data || !hitIp.data) return { error: `${base} ${tips}`, values: { email: raw.email } };
    const sent = await reissueConfirmation(db, parsed.data.email, parsed.data.password);
    return { error: sent === "sent" ? `${base} We have just sent you a new confirmation link. ${tips}` : `${base} ${tips}`, values: { email: raw.email } };
  }
  // A wrong password looks the same whether or not the email has an account (so this can't be used to find out who is registered),
  // but a new customer who never confirmed their email gets a pointer to the confirmation email.
  if (error) return { error: "Incorrect email or password. If you have just signed up, check your inbox, and your spam or promotions folder, for our email to confirm your address first.", values: { email: raw.email } };
  redirect("/dashboard");
}
