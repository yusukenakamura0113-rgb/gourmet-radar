import { describe, expect, it } from "vitest";
import { evaluateOpeningStatus } from "./hours";
import type { OpeningHoursInfo } from "./types";

describe("evaluateOpeningStatus", () => {
  const BASE_NOW = new Date("2026-12-27T13:30:00+09:00"); // 日曜 13:30 JST

  it("returns OPEN when more than 45 minutes remain (boundary: 46 min)", () => {
    const hours: OpeningHoursInfo = {
      openNow: true,
      nextCloseTime: new Date(BASE_NOW.getTime() + 46 * 60_000).toISOString(),
      periods: [],
    };
    const res = evaluateOpeningStatus(hours, BASE_NOW);
    expect(res.status).toBe("OPEN");
    expect(res.minutesUntilClose).toBe(46);
    expect(res.nextCloseTimeJst).toBe("14:16");
  });

  it("returns CLOSING_SOON at exact 45-minute boundary", () => {
    const hours: OpeningHoursInfo = {
      openNow: true,
      nextCloseTime: new Date(BASE_NOW.getTime() + 45 * 60_000).toISOString(),
      periods: [],
    };
    const res = evaluateOpeningStatus(hours, BASE_NOW);
    expect(res.status).toBe("CLOSING_SOON");
    expect(res.minutesUntilClose).toBe(45);
    expect(res.nextCloseTimeJst).toBe("14:15");
  });

  it("returns CLOSING_SOON when 10 minutes remain", () => {
    const hours: OpeningHoursInfo = {
      openNow: true,
      nextCloseTime: new Date(BASE_NOW.getTime() + 10 * 60_000).toISOString(),
      periods: [],
    };
    const res = evaluateOpeningStatus(hours, BASE_NOW);
    expect(res.status).toBe("CLOSING_SOON");
    expect(res.minutesUntilClose).toBe(10);
    expect(res.nextCloseTimeJst).toBe("13:40");
  });

  it("returns CLOSED when openNow is false or nextCloseTime has already passed", () => {
    expect(
      evaluateOpeningStatus(
        { openNow: false, nextCloseTime: null, periods: [] },
        BASE_NOW
      ).status
    ).toBe("CLOSED");

    const passed: OpeningHoursInfo = {
      openNow: true,
      nextCloseTime: new Date(BASE_NOW.getTime() - 5 * 60_000).toISOString(),
      periods: [],
    };
    expect(evaluateOpeningStatus(passed, BASE_NOW).status).toBe("CLOSED");
  });

  it("returns UNKNOWN when openingHours is null or empty", () => {
    expect(evaluateOpeningStatus(null, BASE_NOW).status).toBe("UNKNOWN");
    expect(
      evaluateOpeningStatus(
        { openNow: null, nextCloseTime: null, periods: [] },
        BASE_NOW
      ).status
    ).toBe("UNKNOWN");
  });

  it("evaluates mid-day break from JST periods when nextCloseTime is absent", () => {
    // 日曜 11:30-14:00 (ランチ) / 17:30-22:00 (ディナー)
    const hours: OpeningHoursInfo = {
      openNow: true,
      nextCloseTime: null,
      periods: [
        { open: { day: 0, hour: 11, minute: 30 }, close: { day: 0, hour: 14, minute: 0 } },
        { open: { day: 0, hour: 17, minute: 30 }, close: { day: 0, hour: 22, minute: 0 } },
      ],
    };
    // 13:30 JST -> 14:00 中休みまで残り30分
    const res = evaluateOpeningStatus(hours, BASE_NOW);
    expect(res.status).toBe("CLOSING_SOON");
    expect(res.minutesUntilClose).toBe(30);
    expect(res.nextCloseTimeJst).toBe("14:00");
  });

  it("returns OPEN for 24-hour shops with open-only period", () => {
    const hours: OpeningHoursInfo = {
      openNow: true,
      nextCloseTime: null,
      periods: [{ open: { day: 0, hour: 0, minute: 0 } }],
    };
    const res = evaluateOpeningStatus(hours, BASE_NOW);
    expect(res.status).toBe("OPEN");
    expect(res.minutesUntilClose).toBeNull();
  });
});
