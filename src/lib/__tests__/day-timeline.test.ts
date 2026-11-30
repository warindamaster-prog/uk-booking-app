import { describe, expect, it } from "vitest";
import { blocksOnDay, gaps, minutesOnDay, overlaps } from "../day-timeline";

describe("day timeline helpers", () => {
  it("converts an instant to minutes since local midnight (UK winter and summer)", () => {
    expect(minutesOnDay("2026-11-30T11:30:00Z", "2026-11-30", "Europe/London")).toBe(690);
    expect(minutesOnDay("2026-07-01T10:30:00Z", "2026-07-01", "Europe/London")).toBe(690); // BST = UTC+1
  });
  it("clamps to the day", () => {
    expect(minutesOnDay("2026-11-29T20:00:00Z", "2026-11-30", "Europe/London")).toBe(0);
    expect(minutesOnDay("2026-12-01T20:00:00Z", "2026-11-30", "Europe/London")).toBe(1440);
  });
  it("finds the hours outside the working spans", () => {
    expect(gaps([{ start: 480, end: 720 }, { start: 780, end: 1020 }])).toEqual([
      { start: 0, end: 480 }, { start: 720, end: 780 }, { start: 1020, end: 1440 },
    ]);
    expect(gaps([])).toEqual([{ start: 0, end: 1440 }]);
  });
  it("detects overlap but not touching spans", () => {
    expect(overlaps({ start: 600, end: 660 }, { start: 630, end: 700 })).toBe(true);
    expect(overlaps({ start: 600, end: 660 }, { start: 660, end: 700 })).toBe(false);
  });
  it("lists the blocked time on a day, whole days and parts of days", () => {
    const rows = [
      { staff_id: "a", starts_at: "2026-11-30T12:00:00Z", ends_at: "2026-11-30T13:15:00Z", reason: "Lunch" },
      { staff_id: "b", starts_at: "2026-11-29T00:00:00Z", ends_at: "2026-12-02T00:00:00Z" },
      { staff_id: "c", starts_at: "2026-12-05T09:00:00Z", ends_at: "2026-12-05T10:00:00Z" },
    ];
    const out = blocksOnDay(rows, "2026-11-30", "Europe/London");
    expect(out).toEqual([
      { staffId: "b", start: 0, end: 1440, whole: true, reason: null },
      { staffId: "a", start: 720, end: 795, whole: false, reason: "Lunch" },
    ]);
  });
});
