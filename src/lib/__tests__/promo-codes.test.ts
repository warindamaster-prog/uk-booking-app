import { describe, expect, it } from "vitest";
import { parsePromoCodes, planChangeBlockedByPromo, promoEmailKey, promoPlanForCode, trialDaysForCode } from "../promo-codes";

const setting = "EMCHAMBER:90:2027-11-30:year, FRIEND:120 ,bad,X:0,TOOLONG:9999,BAD DATE:90:soon,ODD:90::weekly";
const now = new Date("2026-12-01T12:00:00Z");

describe("promotion codes for a longer trial", () => {
  it("reads codes with days and an optional last day, and ignores broken entries", () => {
    expect(parsePromoCodes(setting)).toEqual([
      { code: "EMCHAMBER", days: 90, lastDay: "2027-11-30", plan: "year" },
      { code: "FRIEND", days: 120, lastDay: null, plan: null },
    ]);
    expect(parsePromoCodes(undefined)).toEqual([]);
  });
  it("accepts a code in any case and returns its days", () => {
    expect(trialDaysForCode(" emchamber ", now, setting)).toEqual({ code: "EMCHAMBER", days: 90, plan: "year" });
    expect(trialDaysForCode("FRIEND", now, setting)).toEqual({ code: "FRIEND", days: 120, plan: null });
  });
  it("refuses unknown, empty and expired codes", () => {
    expect(trialDaysForCode("NOPE", now, setting)).toBeNull();
    expect(trialDaysForCode("", now, setting)).toBeNull();
    expect(trialDaysForCode("EMCHAMBER", new Date("2027-12-01T00:00:00Z"), setting)).toBeNull();
    expect(trialDaysForCode("EMCHAMBER", new Date("2027-11-30T23:00:00Z"), setting)).not.toBeNull(); // the last day still counts
  });
});

describe("promoEmailKey", () => {
  it("lower-cases and trims", () => {
    expect(promoEmailKey("  Lily@Example.COM ")).toBe("lily@example.com");
  });
  it("treats Gmail dots, +tags and googlemail.com as the same mailbox", () => {
    expect(promoEmailKey("Li.Ly+promo@gmail.com")).toBe("lily@gmail.com");
    expect(promoEmailKey("lily@googlemail.com")).toBe("lily@gmail.com");
  });
  it("keeps dots and +tags for other providers (they can be different mailboxes)", () => {
    expect(promoEmailKey("li.ly+a@example.com")).toBe("li.ly+a@example.com");
  });
});

describe("plan change after a restricted promotion code", () => {
  it("finds the plan a stored code is restricted to", () => {
    expect(promoPlanForCode("emchamber", "EMCHAMBER:90:2027-11-30:year")).toBe("year");
    expect(promoPlanForCode("FRIEND", "FRIEND:90")).toBeNull();
    expect(promoPlanForCode("GONE", "EMCHAMBER:90:2027-11-30:year")).toBeNull();
  });
  it("allows the same or a longer plan, never a shorter one", () => {
    expect(planChangeBlockedByPromo(null, "month")).toBe(false);
    expect(planChangeBlockedByPromo("year", "year")).toBe(false);
    expect(planChangeBlockedByPromo("year", "three_year")).toBe(false);
    expect(planChangeBlockedByPromo("year", "month")).toBe(true);
    expect(planChangeBlockedByPromo("three_year", "year")).toBe(true);
  });
});
