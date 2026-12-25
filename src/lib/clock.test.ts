import { describe, expect, it } from "vitest";

import { clockHours, formatClock } from "@/lib/clock";
import { roomFocus } from "@/lib/story";

const room = { who: 0, focus: 0 };

describe("clockHours", () => {
  it("starts at Friday 9 pm and ends at Sunday 6 am", () => {
    expect(clockHours(0, room)).toBe(21);
    expect(clockHours(5, { who: 4, focus: 1 })).toBe(54);
  });

  it("adds three quarters of an hour per member at the desk", () => {
    expect(clockHours(1, { who: 0, focus: 0 })).toBe(22.5);
    expect(clockHours(1, { who: 0, focus: 1 })).toBe(23.25);
    expect(clockHours(1, { who: 2, focus: 1 })).toBe(24.75);
    expect(clockHours(1, { who: 4, focus: 1 })).toBe(26.25);
  });

  it("uses the desk time from just after stage 0.7 until 1.02", () => {
    expect(clockHours(0.71, room)).toBe(22.5);
    expect(clockHours(1.019, { who: 1, focus: 1 })).toBe(24);
  });

  it("holds Saturday 2:15 am on the street", () => {
    expect(clockHours(1.02, room)).toBe(26.25);
    expect(clockHours(1.5, room)).toBe(26.25);
    expect(clockHours(1.89, room)).toBe(26.25);
    expect(formatClock(clockHours(1.5, room)).label).toBe("Saturday 2:15 am");
  });

  it("moves between the stage times elsewhere", () => {
    expect(clockHours(0.5, room)).toBeCloseTo(21.75);
    expect(clockHours(2, room)).toBe(44);
    expect(clockHours(2.5, room)).toBeCloseTo(47.5);
    expect(clockHours(4, room)).toBe(52.5);
  });

  it("never leaves 21 to 54 across the story", () => {
    for (let s = 0; s <= 5; s += 0.005) {
      const hours = clockHours(s, roomFocus(Math.min(1, s / 5)));
      expect(hours).toBeGreaterThanOrEqual(21);
      expect(hours).toBeLessThanOrEqual(54);
    }
  });
});

describe("formatClock", () => {
  it("names the day and uses a 12-hour clock", () => {
    expect(formatClock(21)).toEqual({ label: "Friday 9:00 pm", face: "9:00" });
    expect(formatClock(26.25)).toEqual({
      label: "Saturday 2:15 am",
      face: "2:15",
    });
    expect(formatClock(54)).toEqual({ label: "Sunday 6:00 am", face: "6:00" });
  });

  it("writes noon and midnight as 12", () => {
    expect(formatClock(24).label).toBe("Saturday 12:00 am");
    expect(formatClock(36).label).toBe("Saturday 12:00 pm");
    expect(formatClock(48.5).label).toBe("Sunday 12:30 am");
  });

  it("floors to the quarter hour", () => {
    expect(formatClock(21.24).face).toBe("9:00");
    expect(formatClock(21.25).face).toBe("9:15");
    expect(formatClock(21.49).face).toBe("9:15");
    expect(formatClock(21.99).label).toBe("Friday 9:45 pm");
  });

  it("stays on Sunday after the end", () => {
    expect(formatClock(80).label).toBe("Sunday 8:00 am");
  });
});
