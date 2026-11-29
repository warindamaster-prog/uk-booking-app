import { z } from "zod";
import { hhmmToMinutes, isValidYmd } from "../time";
import { PHONE_RE } from "./business";
import { uuid } from "./catalog";

/** A booking the owner or a team member adds by hand (a walk-in, or someone who phoned). Name is the only thing about the customer that is required. */
export const manualBookingSchema = z.object({
  serviceId: uuid,
  staffId: uuid,
  date: z.string().refine(isValidYmd, "Choose a date"),
  time: z.string().refine((s) => hhmmToMinutes(s) !== null, "Choose a start time"),
  name: z.string().trim().min(1, "Enter the customer's name").max(100),
  phone: z.union([z.literal(""), z.string().trim().regex(PHONE_RE, "Enter a valid phone number, for example 07700 900123")]).transform((s) => s || null),
  email: z.string().trim().max(254).refine((s) => s === "" || z.email().safeParse(s).success, "Enter a valid email address").transform((s) => (s ? s.toLowerCase() : null)),
});
export type ManualBookingInput = z.infer<typeof manualBookingSchema>;

/** Starting a few hours back is fine (the customer is already in the shop); further back is almost certainly a typo. */
export const MANUAL_MAX_PAST_MS = 12 * 3_600_000;
export const isTooFarPast = (start: Date, now: Date = new Date()) => start.getTime() < now.getTime() - MANUAL_MAX_PAST_MS;
