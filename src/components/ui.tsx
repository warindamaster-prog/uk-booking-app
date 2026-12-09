"use client";

import { useT } from "@/lib/i18n/client";
import Link from "next/link";
import { BrandLogo } from "@/components/brand";
import { LanguageSwitch } from "@/components/language-switch";
import { sans, serif } from "@/lib/fonts";
import type { InputHTMLAttributes, ReactNode } from "react";

export function Field({
  label, name, errors, hint, id: idProp, ...props
}: { label: string; name: string; errors?: string[]; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const t = useT();
  const id = idProp ?? name; // pass `id` when the same field name appears more than once on a page
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = errors?.length ? `${id}-error` : undefined;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-[color:var(--brand-text,#2d4a38)] dark:text-inherit">{t(label)}</label>
      <input
        id={id}
        name={name}
        aria-invalid={errId ? true : undefined}
        aria-describedby={[hintId, errId].filter(Boolean).join(" ") || undefined}
        className="block min-h-12 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base text-[color:var(--brand-ink,#24392e)] outline-none transition placeholder:text-stone-400 focus:border-[color:var(--brand,#34553e)] focus:ring-2 focus:ring-[color:var(--brand-ring,#397451)]/40 aria-[invalid=true]:border-red-600 file:mr-3 file:rounded-md file:border-0 file:bg-[color:var(--brand-soft,#eef3e9)] file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-[color:var(--brand,#34553e)]"
        {...props}
      />
      {hint && <p id={hintId} className="text-sm text-[color:var(--brand-muted,#6b756d)]">{t(hint)}</p>}
      {errId && <p id={errId} className="text-sm text-red-700 dark:text-red-400">{t(errors![0])}</p>}
    </div>
  );
}

export function SubmitButton({ children, pending, disabled }: { children: ReactNode; pending?: boolean; disabled?: boolean }) {
  const t = useT();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="min-h-12 w-full rounded-lg bg-[color:var(--brand,#34553e)] px-4 py-3 text-base font-semibold text-white transition hover:bg-[color:var(--brand-hover,#25422e)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--brand-ring,#397451)] focus-visible:ring-offset-2 disabled:opacity-60"
    >
      {pending ? t("Please wait…") : typeof children === "string" ? t(children) : children}
    </button>
  );
}

export function FormError({ message }: { message?: string }) {
  const t = useT();
  if (!message) return null;
  return <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">{t(message)}</p>;
}

export function Shell({ title, children }: { title: string; children: ReactNode }) {
  const t = useT();
  return (
    <div
      className={`public-light ${sans.variable} ${serif.variable} flex min-h-screen flex-col bg-[color:var(--brand-bg,#fafbf7)] text-[color:var(--brand-ink,#24392e)] selection:bg-[color:var(--brand-soft,#d5e4c7)] [&_a.underline]:text-[color:var(--brand,#215b48)]`}
      style={{ fontFamily: "var(--font-dm-sans), Arial, Helvetica, var(--font-thai), sans-serif" }}
    >
      <header className="mx-auto flex h-20 w-full max-w-[1280px] items-center justify-between gap-5 px-6 lg:px-12">
        <BrandLogo />
        <LanguageSwitch />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-4 sm:pt-8">
        <div className="w-full max-w-md rounded-2xl border border-white bg-white p-6 shadow-[0_24px_70px_-30px_#34453655] sm:p-8">
          <h1 className="mb-6 text-[32px] leading-tight tracking-[-1px]" style={{ fontFamily: "var(--font-dm-serif), Georgia, var(--font-thai), serif" }}>{t(title)}</h1>
          {children}
        </div>
      </main>
      <footer className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-4 border-t border-[color:var(--brand-line,#e1e6d9)] px-6 py-5 text-xs text-[color:var(--brand-muted,#6b756d)] lg:px-12">
        <p>© {new Date().getFullYear()} WP Precision Systems</p>
        <span className="flex gap-5">
          <Link href="/terms" className="flex min-h-11 items-center hover:underline">{t("Terms")}</Link>
          <Link href="/privacy" className="flex min-h-11 items-center hover:underline">{t("Privacy")}</Link>
        </span>
      </footer>
    </div>
  );
}
