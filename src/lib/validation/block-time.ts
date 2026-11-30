import { z } from "zod";
import { hhmmToMinutes, isValidYmd } from "../time";
import { uuid } from "./catalog";

/** Block part of one day for one person (a phone booking not yet entered, a break, an errand). */
export const blockTimeSchema = z.object({
  staffId: uuid,
  date: z.string().refine(isValidYmd, "Choose a date"),
  start: z.string().refine((s) => hhmmToMinutes(s) !== null, "Choose a start time"),
  end: z.string().refine((s) => hhmmToMinutes(s) !== null, "Choose an end time"),
  reason: z.string().trim().max(200, "Keep the note under 200 characters").transform((s) => s || null),
}).refine((d) => (hhmmToMinutes(d.end) ?? 0) > (hhmmToMinutes(d.start) ?? 0), { path: ["end"], message: "The end time must be after the start time" });
