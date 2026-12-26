import { describe, expect, it } from "vitest";
import {
  buildTabelogSearchUrl,
  calculateBayesianScore,
  calculateDistanceMeters,
  calculateGourmetIndex,
  calculateGourmetScore,
  calculateMeanRating,
  filterAndSortPlaces,
  formatDistance,
  formatPriceLevel,
} from "./ranking";
import type { Coordinates, PlaceItem } from "./types";

const SHIBUYA_STATION: Coordinates = { lat: 35.658034, lng: 139.701636 };

const SAMPLE_PLACES: PlaceItem[] = [
  {
    id: "few-high",
    name: "隠れ家ビストロ（口コミ少・超高評価）",
    address: "東京都渋谷区道玄坂1-1-1",
    location: { lat: 35.6585, lng: 139.7005 },
    rating: 4.9,
    userRatingCount: 4,
    priceLevel: "PRICE_LEVEL_EXPENSIVE",
    openNow: true,
    googleMapsUri: "https://maps.google.com/?cid=1",
    primaryTypeDisplayName: "ビストロ",
  },
  {
    id: "many-solid",
    name: "名代ラーメン（口コミ多・高評価）",
    address: "東京都渋谷区宇田川町2-2-2",
    location: { lat: 35.6612, lng: 139.6989 },
    rating: 4.5,
    userRatingCount: 420,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openNow: true,
    googleMapsUri: "https://maps.google.com/?cid=2",
    primaryTypeDisplayName: "ラーメン店",
  },
  {
    id: "very-many-good",
    name: "老舗居酒屋（口コミ超多・安定評価）",
    address: "東京都渋谷区渋谷3-3-3",
    location: { lat: 35.6572, lng: 139.7055 },
    rating: 4.3,
    userRatingCount: 1200,
    priceLevel: "PRICE_LEVEL_MODERATE",
    openNow: false,
    googleMapsUri: "https://maps.google.com/?cid=3",
    primaryTypeDisplayName: "居酒屋",
  },
  {
    id: "closest-mid",
    name: "駅前カフェ（最寄り・中評価）",
    address: "東京都渋谷区道玄坂1-0-1",
    location: { lat: 35.6581, lng: 139.7017 },
    rating: 3.9,
    userRatingCount: 85,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openNow: true,
    googleMapsUri: "https://maps.google.com/?cid=4",
    primaryTypeDisplayName: "カフェ",
  },
  {
    id: "unrated",
    name: "新規オープン鮨（評価なし）",
    address: "東京都渋谷区桜丘町4-4-4",
    location: { lat: 35.6565, lng: 139.7001 },
    rating: null,
    userRatingCount: 0,
    priceLevel: null,
    openNow: null,
    googleMapsUri: "https://maps.google.com/?cid=5",
    primaryTypeDisplayName: "寿司店",
  },
];

describe("calculateBayesianScore", () => {
  it("computes the exact Bayesian weighted rating with default m = 30", () => {
    // (30 / 60) * 4.6 + (30 / 60) * 4.0 = 4.3
    expect(calculateBayesianScore(4.6, 30, 4.0)).toBeCloseTo(4.3, 6);
  });

  it("ranks a well-reviewed 4.5-star shop above a 4-review 4.9-star shop", () => {
    const mean = 4.0;
    const solidMany = calculateBayesianScore(4.5, 420, mean, 30);
    const rareHigh = calculateBayesianScore(4.9, 4, mean, 30);
    expect(solidMany).toBeGreaterThan(rareHigh);
    expect(rareHigh).toBeCloseTo((4 * 4.9 + 30 * 4.0) / 34, 6);
  });

  it("returns meanRating when review count is 0 or negative", () => {
    expect(calculateBayesianScore(5.0, 0, 3.85)).toBeCloseTo(3.85, 6);
    expect(calculateBayesianScore(5.0, -5, 3.85)).toBeCloseTo(3.85, 6);
  });

  it("supports custom prior weight m", () => {
    // (10 / 20) * 5.0 + (10 / 20) * 3.0 = 4.0
    expect(calculateBayesianScore(5.0, 10, 3.0, 10)).toBeCloseTo(4.0, 6);
  });
});

describe("calculateMeanRating", () => {
  it("ignores null ratings and averages valid ones", () => {
    // (4.9 + 4.5 + 4.3 + 3.9) / 4 = 4.4
    expect(calculateMeanRating(SAMPLE_PLACES)).toBeCloseTo(4.4, 6);
  });

  it("returns fallback mean when no rated places exist", () => {
    expect(calculateMeanRating([{ rating: null }])).toBeCloseTo(3.8, 6);
    expect(calculateMeanRating([], 4.1)).toBeCloseTo(4.1, 6);
  });
});

describe("calculateDistanceMeters (Haversine)", () => {
  it("returns 0 for identical coordinates", () => {
    expect(
      calculateDistanceMeters(
        SHIBUYA_STATION.lat,
        SHIBUYA_STATION.lng,
        SHIBUYA_STATION.lat,
        SHIBUYA_STATION.lng
      )
    ).toBe(0);
  });

  it("computes accurate real-world distance between Shibuya and Harajuku (~1.38km)", () => {
    const harajuku = { lat: 35.670168, lng: 139.702687 };
    const meters = calculateDistanceMeters(
      SHIBUYA_STATION.lat,
      SHIBUYA_STATION.lng,
      harajuku.lat,
      harajuku.lng
    );
    expect(meters).toBeGreaterThan(1300);
    expect(meters).toBeLessThan(1450);
  });

  it("is symmetric between point A and point B", () => {
    const tokyo = { lat: 35.681236, lng: 139.767125 };
    const ab = calculateDistanceMeters(
      SHIBUYA_STATION.lat,
      SHIBUYA_STATION.lng,
      tokyo.lat,
      tokyo.lng
    );
    const ba = calculateDistanceMeters(
      tokyo.lat,
      tokyo.lng,
      SHIBUYA_STATION.lat,
      SHIBUYA_STATION.lng
    );
    expect(ab).toBeCloseTo(ba, 6);
  });
});

describe("formatting and helper utilities", () => {
  it("formats meters and kilometers cleanly", () => {
    expect(formatDistance(85.4)).toBe("85m");
    expect(formatDistance(999)).toBe("999m");
    expect(formatDistance(1000)).toBe("1.0km");
    expect(formatDistance(1460)).toBe("1.5km");
  });

  it("formats Google Places price levels", () => {
    expect(formatPriceLevel("PRICE_LEVEL_INEXPENSIVE")).toBe("¥");
    expect(formatPriceLevel("PRICE_LEVEL_MODERATE")).toBe("¥¥");
    expect(formatPriceLevel("PRICE_LEVEL_EXPENSIVE")).toBe("¥¥¥");
    expect(formatPriceLevel("PRICE_LEVEL_VERY_EXPENSIVE")).toBe("¥¥¥¥");
    expect(formatPriceLevel(null)).toBeNull();
  });

  it("builds an encoded Tabelog Google search URL", () => {
    const url = buildTabelogSearchUrl("麺屋 渋谷", "東京都渋谷区道玄坂1-2-3");
    expect(url).toBe(
      `https://www.google.com/search?q=${encodeURIComponent("食べログ 麺屋 渋谷 東京都渋谷区道玄坂1-2-3")}`
    );
  });
});

describe("filterAndSortPlaces", () => {
  it("sorts by Bayesian score descending by default (reliability over raw rating)", () => {
    const result = filterAndSortPlaces(SAMPLE_PLACES, SHIBUYA_STATION, {
      sortBy: "bayesian",
      openNowOnly: false,
      minReviewCount: 0,
    });

    expect(result.totalCount).toBe(5);
    expect(result.meanRating).toBeCloseTo(4.4, 6);
    // many-solid (4.5, 420) beats few-high (4.9, 4)
    expect(result.items[0].id).toBe("many-solid");
    expect(result.items[1].id).toBe("few-high");
  });

  it("sorts by raw star rating descending", () => {
    const result = filterAndSortPlaces(SAMPLE_PLACES, SHIBUYA_STATION, {
      sortBy: "rating",
      openNowOnly: false,
      minReviewCount: 0,
    });

    expect(result.items.map((p) => p.id)).toEqual([
      "few-high",
      "many-solid",
      "very-many-good",
      "closest-mid",
      "unrated",
    ]);
  });

  it("sorts by review count descending", () => {
    const result = filterAndSortPlaces(SAMPLE_PLACES, SHIBUYA_STATION, {
      sortBy: "reviews",
      openNowOnly: false,
      minReviewCount: 0,
    });

    expect(result.items.map((p) => p.id)).toEqual([
      "very-many-good",
      "many-solid",
      "closest-mid",
      "few-high",
      "unrated",
    ]);
  });

  it("sorts by distance ascending", () => {
    const result = filterAndSortPlaces(SAMPLE_PLACES, SHIBUYA_STATION, {
      sortBy: "distance",
      openNowOnly: false,
      minReviewCount: 0,
    });

    expect(result.items[0].id).toBe("closest-mid");
    for (let i = 1; i < result.items.length; i++) {
      expect(result.items[i].distanceMeters).toBeGreaterThanOrEqual(
        result.items[i - 1].distanceMeters
      );
    }
  });

  it("filters by openNowOnly and minReviewCount without changing meanRating baseline", () => {
    const result = filterAndSortPlaces(SAMPLE_PLACES, SHIBUYA_STATION, {
      sortBy: "bayesian",
      openNowOnly: true,
      minReviewCount: 30,
    });

    expect(result.meanRating).toBeCloseTo(4.4, 6);
    expect(result.totalCount).toBe(5);
    expect(result.items.map((p) => p.id)).toEqual(["many-solid", "closest-mid"]);
  });

  it("filters by minReviewCount = 100", () => {
    const result = filterAndSortPlaces(SAMPLE_PLACES, SHIBUYA_STATION, {
      sortBy: "bayesian",
      openNowOnly: false,
      minReviewCount: 100,
    });

    expect(result.items.map((p) => p.id)).toEqual(["many-solid", "very-many-good"]);
  });

  it("ranks strong independent restaurants above high-volume chain stores and supports excludeChains", () => {
    const placesWithChain: PlaceItem[] = [
      {
        id: "chain-ramen",
        name: "一蘭 渋谷店",
        address: "東京都渋谷区神南1-22-7",
        location: { lat: 35.661, lng: 139.701 },
        rating: 4.4,
        userRatingCount: 5400,
        priceLevel: "PRICE_LEVEL_INEXPENSIVE",
        openNow: true,
        googleMapsUri: "https://maps.google.com/?cid=10",
        primaryTypeDisplayName: "ラーメン屋",
      },
      {
        id: "indie-ramen",
        name: "中華そば 琥珀堂",
        address: "東京都渋谷区道玄坂1-14-8",
        location: { lat: 35.659, lng: 139.702 },
        rating: 4.5,
        userRatingCount: 140,
        priceLevel: "PRICE_LEVEL_INEXPENSIVE",
        openNow: true,
        googleMapsUri: "https://maps.google.com/?cid=11",
        primaryTypeDisplayName: "ラーメン屋",
      },
    ];

    const withChains = filterAndSortPlaces(placesWithChain, SHIBUYA_STATION, {
      sortBy: "bayesian",
      openNowOnly: false,
      excludeChains: false,
      minReviewCount: 0,
    });
    expect(withChains.items[0].id).toBe("indie-ramen");
    expect(withChains.items[1].isChain).toBe(true);
    expect(withChains.items[0].gourmetIndex).toBeGreaterThan(
      withChains.items[1].gourmetIndex
    );

    const withoutChains = filterAndSortPlaces(placesWithChain, SHIBUYA_STATION, {
      sortBy: "bayesian",
      openNowOnly: false,
      excludeChains: true,
      minReviewCount: 0,
    });
    expect(withoutChains.items.map((p) => p.id)).toEqual(["indie-ramen"]);
    expect(withoutChains.excludedChainCount).toBe(1);
  });
});

describe("Tabelog-style gourmet scoring", () => {
  it("caps excessive review volume advantage via logarithmic compression", () => {
    const indie = calculateGourmetScore(4.5, 160, 4.1, { isChain: false });
    const hugeChain = calculateGourmetScore(4.4, 6000, 4.1, { isChain: true });
    expect(indie).toBeGreaterThan(hugeChain);
  });

  it("maps gourmet scores into a realistic Tabelog-like 3.00-4.20 scale", () => {
    const ordinary = calculateGourmetIndex(3.75, 120);
    const great = calculateGourmetIndex(4.5, 200);
    const lowReviewHigh = calculateGourmetIndex(4.65, 5);
    expect(ordinary).toBeGreaterThanOrEqual(3.0);
    expect(ordinary).toBeLessThan(3.25);
    expect(great).toBeGreaterThanOrEqual(3.5);
    expect(great).toBeLessThan(3.85);
    expect(lowReviewHigh).toBeLessThan(great);
  });
});
