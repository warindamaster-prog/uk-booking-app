import { describe, expect, it } from "vitest";
import { isTooFarPast, manualBookingSchema } from "../validation/manual-booking";

const ok = { serviceId: "11111111-1111-4111-8111-111111111111", staffId: "22222222-2222-4222-8222-222222222222", date: "2026-12-05", time: "14:30", name: "Walk-in", phone: "", email: "" };

describe("adding a booking by hand", () => {
  it("needs only the name of the customer", () => {
    const r = manualBookingSchema.safeParse(ok);
    expect(r.success && r.data).toMatchObject({ name: "Walk-in", phone: null, email: null });
  });
  it("cleans a phone number and an email when given", () => {
    const r = manualBookingSchema.safeParse({ ...ok, phone: "07700 900123", email: " Sam@Example.COM " });
    expect(r.success && r.data).toMatchObject({ phone: "07700 900123", email: "sam@example.com" });
  });
  it("refuses a missing name, a bad time, a bad email and a bad phone", () => {
    expect(manualBookingSchema.safeParse({ ...ok, name: "  " }).success).toBe(false);
    expect(manualBookingSchema.safeParse({ ...ok, time: "" }).success).toBe(false);
    expect(manualBookingSchema.safeParse({ ...ok, email: "nope" }).success).toBe(false);
    expect(manualBookingSchema.safeParse({ ...ok, phone: "abc" }).success).toBe(false);
  });
  it("allows a start a few hours back (a customer already in the shop) but not days back", () => {
    const now = new Date("2026-12-05T12:00:00Z");
    expect(isTooFarPast(new Date("2026-12-05T09:00:00Z"), now)).toBe(false);
    expect(isTooFarPast(new Date("2026-12-04T09:00:00Z"), now)).toBe(true);
  });
});
