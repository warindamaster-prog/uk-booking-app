import { z } from "zod";
import { PHONE_RE } from "./business";

export const CANCELLATION_PRESETS = [0, 1, 2, 4, 12, 24, 48, 72, 168] as const;

export function cancellationLabel(hours: number): string {
  if (hours === 0) return "Any time before the appointment starts";
  if (hours === 168) return "Up to 7 days before";
  if (hours % 24 === 0) return `Up to ${hours / 24} day${hours === 24 ? "" : "s"} before`;
  return `Up to ${hours} hour${hours === 1 ? "" : "s"} before`;
}

/** How soon before a start time customers may still book online (minutes). */
export const MIN_NOTICE_PRESETS = [0, 15, 30, 60, 120, 240, 720, 1440] as const;

export function minNoticeLabel(minutes: number): string {
  if (minutes === 0) return "No minimum: customers can book right up to the start";
  if (minutes % 1440 === 0) return `At least ${minutes / 1440} day${minutes === 1440 ? "" : "s"} before`;
  if (minutes % 60 === 0) return `At least ${minutes / 60} hour${minutes === 60 ? "" : "s"} before`;
  return `At least ${minutes} minutes before`;
}

export const settingsSchema = z.object({
  confirmationMessage: z.string().max(1000, "Keep your message under 1,000 characters").default("").transform((s) => s.replace(/\r\n?/g, "\n").trim() || null),
  showContact: z.boolean(),
  depositPolicy: z.string().max(600, "Keep your policy under 600 characters").default("").transform((s) => s.replace(/\r\n?/g, "\n").trim() || null),
  depositRefundable: z.enum(["yes", "no"]).default("yes").transform((v) => v === "yes"),
  ownerName: z.string().trim().min(1, "Enter the owner's name").max(100),
  email: z.email("Enter a valid email address").max(254).transform((s) => s.trim().toLowerCase()),
  phone: z.string().trim().regex(PHONE_RE, "Enter a valid phone number, for example 07700 900123"),
  cancellationHours: z.string().trim().regex(/^\d+$/, "Choose a cancellation window").transform(Number)
    .refine((n) => n >= 0 && n <= 720, "Choose a cancellation window"),
  minNoticeMinutes: z.string().trim().regex(/^\d+$/, "Choose how much notice you need").transform(Number)
    .refine((n) => n >= 0 && n <= 10080, "Choose how much notice you need"),
  privacyUrl: z.union([z.literal(""), z.url("Enter a full web address starting with https://").max(500)
    .refine((u) => u.startsWith("https://"), "The address must start with https://")])
    .transform((s) => s || null),
});
