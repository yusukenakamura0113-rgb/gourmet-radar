import { describe, expect, it } from "vitest";
import {
  normalizeStationQuery,
  searchStations,
  TOTAL_STATION_COUNT,
} from "./stations";

describe("stations dataset and search", () => {
  it("contains over 9,000 railway stations across all 47 prefectures", () => {
    expect(TOTAL_STATION_COUNT).toBeGreaterThan(9000);
    for (let pref = 1; pref <= 47; pref++) {
      const res = searchStations({ prefCode: pref, limit: 1 });
      expect(res.matchedCount).toBeGreaterThan(0);
    }
  });

  it("normalizes trailing 駅, whitespace, and katakana/hiragana", () => {
    expect(normalizeStationQuery(" 渋谷駅 ")).toBe("渋谷");
    expect(normalizeStationQuery("ナンバ")).toBe("なんば");
    expect(normalizeStationQuery("JR難波駅")).toBe("jr難波");
  });

  it("prioritizes exact station matches and major hubs", () => {
    const res = searchStations({ query: "渋谷駅" });
    expect(res.stations[0].name).toBe("渋谷");
    expect(res.stations[0].prefecture).toBe("東京都");
    expect(res.stations[0].lineCount).toBeGreaterThanOrEqual(5);
  });

  it("finds regional, suburban, and recently opened stations nationwide", () => {
    expect(searchStations({ query: "吉祥寺" }).stations[0].name).toBe("吉祥寺");
    expect(searchStations({ query: "中目黒" }).stations[0].name).toBe("中目黒");
    expect(searchStations({ query: "高輪ゲートウェイ" }).stations[0].name).toBe(
      "高輪ゲートウェイ"
    );
    expect(searchStations({ query: "箕面萱野" }).stations[0].prefecture).toBe(
      "大阪府"
    );
    expect(searchStations({ query: "古島" }).stations[0].prefecture).toBe(
      "沖縄県"
    );
  });

  it("supports searching by railway line name and filtering by prefecture", () => {
    const yamanote = searchStations({ query: "山手線", prefCode: 13 });
    expect(yamanote.matchedCount).toBeGreaterThanOrEqual(15);
    expect(yamanote.stations.some((s) => s.name === "渋谷")).toBe(true);
    expect(yamanote.stations.some((s) => s.name === "新宿")).toBe(true);
    expect(yamanote.stations.every((s) => s.prefCode === 13)).toBe(true);
  });
});
