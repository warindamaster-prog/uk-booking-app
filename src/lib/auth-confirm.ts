import "server-only";
import { renderConfirmEmail } from "@/lib/auth-email";
import { sendAccountEmail } from "@/lib/auth-mail";
import { publicEnv } from "@/lib/env";
import type { createAdminClient } from "@/lib/supabase/admin";

type Db = ReturnType<typeof createAdminClient>;

/**
 * Sends a fresh confirmation link to someone who signed up but never confirmed. The caller has just seen the right password for this
 * unconfirmed account, so nothing is revealed and nobody else can use this. An unconfirmed account holds no data, so it is replaced by a new
 * one (same email and password) that comes with a new one-time link. Returns "sent", "confirmed" (nothing to do) or "failed".
 */
export async function reissueConfirmation(db: Db, email: string, password: string): Promise<"sent" | "confirmed" | "failed"> {
  try {
    const probe = await db.auth.admin.generateLink({ type: "recovery", email });
    const user = probe.data?.user;
    if (probe.error || !user) return "failed";
    if (user.email_confirmed_at) return "confirmed";
    const del = await db.auth.admin.deleteUser(user.id);
    if (del.error) return "failed";
    const gen = await db.auth.admin.generateLink({ type: "signup", email, password });
    const token = gen.data?.properties?.hashed_token;
    if (gen.error || !token) return "failed";
    const site = publicEnv().NEXT_PUBLIC_SITE_URL;
    await sendAccountEmail(email, renderConfirmEmail(`${site}/signup/confirm?token_hash=${encodeURIComponent(token)}`));
    return "sent";
  } catch (e) {
    console.error("could not send a new confirmation link", e instanceof Error ? e.message : e);
    return "failed";
  }
}
