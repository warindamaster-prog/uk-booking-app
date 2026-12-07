import { CopyLink } from "@/components/copy-link";
import { getT } from "@/lib/i18n/server";

/** How a shop puts its booking link on its own Google Business Profile, so a "Book online" button shows on Google Search and Maps. */
export async function GoogleLinkCard({ url }: { url: string }) {
  const t = await getT();
  return (
    <section id="google" aria-labelledby="google-h" className="scroll-mt-4 space-y-4 rounded-2xl border border-[color:var(--brand-border,#dce5ca)] bg-[color:var(--brand-soft,#f3f7ea)] p-5">
      <div>
        <h2 id="google-h" className="text-lg font-semibold">{t("Get bookings from Google")}</h2>
        <p className="mt-1 text-sm">{t("Add your booking link to your Google Business Profile. A Book online button then shows when customers find you on Google Search and Maps, and takes them to your booking page here.")}</p>
      </div>
      <ol className="space-y-4 text-sm">
        <li>
          <p className="font-medium">{t("1. Copy your booking link")}</p>
          <CopyLink url={url} />
        </li>
        <li className="space-y-2">
          <p className="font-medium">{t("2. Open your Google Business Profile")}</p>
          <p>{t("Sign in with the Google account that is an owner or manager of your shop's profile.")}</p>
          <a href="https://business.google.com" target="_blank" rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-lg bg-[color:var(--brand,#34553e)] px-4 text-sm font-semibold text-[color:var(--brand-on,#fff)]">{t("Open Google Business Profile")} ↗</a>
        </li>
        <li>
          <p className="font-medium">{t("3. Paste it as your booking link")}</p>
          <p className="mt-1">{t("Choose Edit profile, find Bookings (the appointment link), paste the link and save. The menu names can differ a little.")}</p>
        </li>
      </ol>
      <p className="text-sm text-[color:var(--brand-muted,#5f6b57)]">{t("Google can take a few days to show the button. If your profile already has a booking link from another service, replace it. We cannot add the link for you: it has to be done in your own Google account.")}</p>
    </section>
  );
}
