import type { Metadata } from "next";
import Link from "next/link";
import { Shell } from "@/components/ui";
import { getT } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Check your email" };

export default async function CheckEmailPage() {
  const t = await getT();
  return (
    <Shell title="Check your email">
      <p>{t("We've sent you a confirmation link. Open it to finish setting up your business.")}</p>
      <div className="mt-5 space-y-2 text-sm">
        <p className="font-medium">{t("Can't see it?")}</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>{t("Look in your spam, junk or promotions folder. The email comes from Get It Book.")}</li>
          <li>{t("It can take a few minutes. Check that you typed your email address correctly.")}</li>
          <li>{t("Still nothing? Try logging in with the email and password you signed up with. We will send you a new link.")}</li>
        </ul>
      </div>
      <Link href="/login" className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-neutral-900 px-4 py-2 font-medium text-white dark:bg-white dark:text-neutral-900">{t("Go to log in")}</Link>
    </Shell>
  );
}
