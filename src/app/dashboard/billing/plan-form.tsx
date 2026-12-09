"use client";

import { useActionState, useState } from "react";
import { changePlan } from "./actions";
import { FormError, SubmitButton } from "@/components/ui";
import type { FormState } from "@/lib/form";
import { formatPence } from "@/lib/money";
import { PRICING, pricePence, yearlySavingPence, threeYearSavingVsMonthlyPence, type PlanInterval } from "@/lib/pricing";
import { planChangeBlockedByPromo, type PromoPlan } from "@/lib/promo-codes";
import { useT } from "@/lib/i18n/client";

/** Pick monthly, yearly or the 3-year plan again, before subscribing. The price shown is what will be paid after the trial. */
export function PlanForm({ current, seats, smsPacks, threeYearOn, promoLock }: {
  current: PlanInterval; seats: number; smsPacks: number; threeYearOn: boolean; promoLock: PromoPlan | null;
}) {
  const t = useT();
  const [state, action, pending] = useActionState<FormState, FormData>(changePlan, {});
  const [chosen, setChosen] = useState<PlanInterval>(current);
  const options: PlanInterval[] = threeYearOn || current === "three_year" ? ["month", "year", "three_year"] : ["month", "year"];

  return (
    <form action={action} className="space-y-4" noValidate>
      <FormError message={state.error} />
      {state.message && <p role="status" className="rounded-md border border-green-700 p-3 text-sm text-green-800 dark:text-green-400">{t(state.message)}</p>}
      <fieldset className="space-y-2">
        <legend className="sr-only">{t("Plan")}</legend>
        {options.map((i) => {
          const needsMore = i === "three_year" && seats < PRICING.threeYearMinSeats;
          const smsBlocks = i === "three_year" && smsPacks > 0;
          const locked = planChangeBlockedByPromo(promoLock, i);
          const off = needsMore || smsBlocks || locked;
          const price = needsMore ? null : pricePence(seats, i, i === "three_year" ? 0 : smsPacks); // the 3-year price is not defined below the minimum team
          return (
            <label key={i} className={`flex items-start gap-3 rounded-lg border-2 p-4 ${chosen === i ? "border-[color:var(--brand,#34553e)] bg-[color:var(--brand-soft,#edf2e1)]" : "border-stone-200"} ${off ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>
              <input type="radio" name="interval" value={i} checked={chosen === i} disabled={off} onChange={() => setChosen(i)} className="mt-1 h-5 w-5 accent-[#34553e]" />
              <span>
                <span className="block font-medium">{t(i === "month" ? "Monthly" : i === "year" ? "Yearly (12 months for the price of 10)" : "3-year prepaid: 35% off")}</span>
                <span className="block text-sm">
                  {price === null ? null : i === "three_year" ? t("{price} + VAT, paid once for 3 years", { price: formatPence(price) }) : t("{price} + VAT per {interval}", { price: formatPence(price), interval: t(i) })}
                  {i === "year" && ` (${t("save {amount}", { amount: formatPence(yearlySavingPence(seats)) })})`}
                  {i === "three_year" && !needsMore && ` (${t("save {amount}", { amount: formatPence(threeYearSavingVsMonthlyPence(seats)) })})`}
                </span>
                {needsMore && <span className="block text-sm">{t("Needs at least {n} staff.", { n: PRICING.threeYearMinSeats })}</span>}
                {smsBlocks && <span className="block text-sm">{t("SMS packs are not part of the 3-year plan. Remove them first.")}</span>}
                {locked && <span className="block text-sm">{t("Not available with your promotion code.")}</span>}
              </span>
            </label>
          );
        })}
      </fieldset>
      <SubmitButton pending={pending}>Change plan</SubmitButton>
    </form>
  );
}
