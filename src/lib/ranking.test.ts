import { describe, expect, it } from "vitest";
import {
  buildCoinParkingUrl,
  buildLatestStatusSearchUrl,
  buildShareText,
  buildTabelogSearchUrl,
  calculateBayesianScore,
  calculateCompassDirection,
  calculateDistanceMeters,
  calculateGourmetIndex,
  calculateGourmetScore,
  calculateMeanRating,
  calculateWalkingMinutes,
  filterAndSortPlaces,
  formatDistance,
  formatPriceLevel,
  isLowSampleRiskPlace,
  matchesBudgetFilter,
  pickKoharuRecommendation,
} from "./ranking";
import type { Coordinates, PlaceItem } from "./types";

const SHIBUYA_STATION: Coordinates = { lat: 35.658034, lng: 139.701636 };

function makePlace(partial: Partial<PlaceItem> & { id: string; name: string }): PlaceItem {
  return {
    address: "東京都渋谷区道玄坂1-1-1",
    location: { lat: 35.6585, lng: 139.7005 },
    rating: 4.3,
    userRatingCount: 120,
    priceLevel: "PRICE_LEVEL_MODERATE",
    openNow: true,
    openingHours: { openNow: true, nextCloseTime: null, periods: [] },
    payment: null,
    parking: null,
    goodForChildren: null,
    reservable: null,
    googleMapsUri: "https://maps.google.com/?cid=1",
    primaryTypeDisplayName: "レストラン",
    ...partial,
  };
}

const SAMPLE_PLACES: PlaceItem[] = [
  makePlace({
    id: "few-high",
    name: "隠れ家ビストロ（口コミ少・超高評価）",
    rating: 4.9,
    userRatingCount: 4,
    priceLevel: "PRICE_LEVEL_EXPENSIVE",
    primaryTypeDisplayName: "ビストロ",
  }),
  makePlace({
    id: "many-solid",
    name: "名代ラーメン（口コミ多・高評価）",
    location: { lat: 35.6612, lng: 139.6989 },
    rating: 4.5,
    userRatingCount: 420,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    primaryTypeDisplayName: "ラーメン店",
  }),
  makePlace({
    id: "very-many-good",
    name: "老舗居酒屋（口コミ超多・安定評価）",
    location: { lat: 35.6572, lng: 139.7055 },
    rating: 4.3,
    userRatingCount: 1200,
    openNow: false,
    openingHours: { openNow: false, nextCloseTime: null, periods: [] },
    primaryTypeDisplayName: "居酒屋",
  }),
  makePlace({
    id: "closest-mid",
    name: "駅前カフェ（最寄り・中評価）",
    location: { lat: 35.6581, lng: 139.7017 },
    rating: 3.9,
    userRatingCount: 85,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    primaryTypeDisplayName: "カフェ",
  }),
  makePlace({
    id: "unrated",
    name: "新規オープン鮨（評価なし）",
    location: { lat: 35.6565, lng: 139.7001 },
    rating: null,
    userRatingCount: 0,
    priceLevel: null,
    openNow: null,
    openingHours: null,
    primaryTypeDisplayName: "寿司店",
  }),
];

describe("calculateBayesianScore", () => {
  it("computes exact Bayesian weighted rating with default m = 30", () => {
    expect(calculateBayesianScore(4.6, 30, 4.0)).toBeCloseTo(4.3, 6);
  });

  it("ranks a well-reviewed 4.5-star shop above a 4-review 4.9-star shop", () => {
    const mean = 4.0;
    const solidMany = calculateBayesianScore(4.5, 420, mean, 30);
    const rareHigh = calculateBayesianScore(4.9, 4, mean, 30);
    expect(solidMany).toBeGreaterThan(rareHigh);
  });

  it("returns meanRating when review count is 0 or negative", () => {
    expect(calculateBayesianScore(5.0, 0, 3.85)).toBeCloseTo(3.85, 6);
    expect(calculateBayesianScore(5.0, -5, 3.85)).toBeCloseTo(3.85, 6);
  });

  it("supports custom prior weight m", () => {
    expect(calculateBayesianScore(5.0, 10, 3.0, 10)).toBeCloseTo(4.0, 6);
  });
});

describe("isLowSampleRiskPlace", () => {
  it("flags rating >= 4.7 with fewer than 20 reviews", () => {
    expect(isLowSampleRiskPlace(4.9, 6)).toBe(true);
    expect(isLowSampleRiskPlace(4.7, 19)).toBe(true);
    expect(isLowSampleRiskPlace(4.7, 20)).toBe(false);
    expect(isLowSampleRiskPlace(4.6, 5)).toBe(false);
    expect(isLowSampleRiskPlace(null, 0)).toBe(false);
  });
});

describe("calculateMeanRating & Haversine distance", () => {
  it("averages valid ratings and ignores nulls", () => {
    expect(calculateMeanRating(SAMPLE_PLACES)).toBeCloseTo(4.4, 6);
    expect(calculateMeanRating([], 4.1)).toBeCloseTo(4.1, 6);
  });

  it("calculates Haversine distance accurately", () => {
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
});

describe("URL & formatting helpers", () => {
  it("formats distance and price level", () => {
    expect(formatDistance(85.4)).toBe("85m");
    expect(formatDistance(1460)).toBe("1.5km");
    expect(formatPriceLevel("PRICE_LEVEL_INEXPENSIVE")).toBe("¥");
    expect(formatPriceLevel("PRICE_LEVEL_EXPENSIVE")).toBe("¥¥¥");
  });

  it("builds Tabelog, coin parking, and latest status external links", () => {
    expect(buildTabelogSearchUrl("麺屋 渋谷", "東京都渋谷区")).toBe(
      `https://www.google.com/search?q=${encodeURIComponent("食べログ 麺屋 渋谷 東京都渋谷区")}`
    );
    expect(buildCoinParkingUrl(35.658, 139.701)).toBe(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("コインパーキング 35.658,139.701")}`
    );
    expect(buildLatestStatusSearchUrl("中華そば 琥珀堂")).toBe(
      `https://www.google.com/search?q=${encodeURIComponent("中華そば 琥珀堂 売り切れ OR 臨時休業")}`
    );
  });
});

describe("scene-based ranking & client filters", () => {
  it("boosts parking + child-friendly shops in family_car scene", () => {
    const places: PlaceItem[] = [
      makePlace({
        id: "no-parking",
        name: "駅前イタリアン",
        rating: 4.5,
        userRatingCount: 150,
        parking: { hasParking: false, freeParking: false, paidParking: false },
        goodForChildren: false,
      }),
      makePlace({
        id: "family-friendly",
        name: "郊外ファミリー和食",
        rating: 4.3,
        userRatingCount: 140,
        parking: { hasParking: true, freeParking: true, paidParking: false },
        goodForChildren: true,
        reservable: true,
      }),
    ];

    const res = filterAndSortPlaces(places, SHIBUYA_STATION, {
      scene: "family_car",
      sortBy: "bayesian",
      openNowOnly: false,
      minReviewCount: 30,
    });
    expect(res.items[0].id).toBe("family-friendly");
    expect(res.items[0].koharuComment).toContain("駐車場");
  });

  it("boosts inexpensive & close shops in solo scene", () => {
    const places: PlaceItem[] = [
      makePlace({
        id: "far-expensive",
        name: "高級フレンチ",
        location: { lat: 35.662, lng: 139.704 },
        rating: 4.5,
        userRatingCount: 120,
        priceLevel: "PRICE_LEVEL_EXPENSIVE",
      }),
      makePlace({
        id: "close-cheap",
        name: "駅前立ち食い蕎麦",
        location: { lat: 35.6582, lng: 139.7018 },
        rating: 4.3,
        userRatingCount: 100,
        priceLevel: "PRICE_LEVEL_INEXPENSIVE",
      }),
    ];

    const res = filterAndSortPlaces(places, SHIBUYA_STATION, {
      scene: "solo",
      sortBy: "bayesian",
      openNowOnly: true,
      minReviewCount: 0,
    });
    expect(res.items[0].id).toBe("close-cheap");
  });

  it("filters by parkingOnly, goodForChildrenOnly, and excludeChains", () => {
    const places: PlaceItem[] = [
      makePlace({
        id: "chain",
        name: "一蘭 渋谷店",
        parking: { hasParking: true, freeParking: false, paidParking: true },
        goodForChildren: true,
      }),
      makePlace({
        id: "local-ok",
        name: "地元食堂 まるき",
        parking: { hasParking: true, freeParking: true, paidParking: false },
        goodForChildren: true,
      }),
      makePlace({
        id: "local-no-parking",
        name: "路地裏バー",
        parking: { hasParking: false, freeParking: false, paidParking: false },
        goodForChildren: false,
      }),
    ];

    const res = filterAndSortPlaces(places, SHIBUYA_STATION, {
      scene: "business_local",
      sortBy: "bayesian",
      openNowOnly: false,
      parkingOnly: true,
      goodForChildrenOnly: true,
      excludeChains: true,
      minReviewCount: 0,
    });

    expect(res.items.map((p) => p.id)).toEqual(["local-ok"]);
    expect(res.excludedChainCount).toBe(1);
  });

  it("caps excessive review advantage and scales Gourmet Index realistically", () => {
    const indie = calculateGourmetScore(4.5, 160, 4.1, { isChain: false });
    const chain = calculateGourmetScore(4.4, 6000, 4.1, { isChain: true });
    expect(indie).toBeGreaterThan(chain);
    expect(calculateGourmetIndex(4.5, 200)).toBeGreaterThanOrEqual(3.5);
    expect(calculateGourmetIndex(3.75, 120)).toBeLessThan(3.25);
  });

  it("computes walking minutes, compass direction, budget filter, share text, and Koharu pick", () => {
    expect(calculateWalkingMinutes(80)).toBe(1);
    expect(calculateWalkingMinutes(240)).toBe(3);
    expect(calculateWalkingMinutes(241)).toBe(4);

    // North & East from Shibuya
    expect(
      calculateCompassDirection(
        SHIBUYA_STATION.lat,
        SHIBUYA_STATION.lng,
        SHIBUYA_STATION.lat + 0.01,
        SHIBUYA_STATION.lng
      )
    ).toBe("北");
    expect(
      calculateCompassDirection(
        SHIBUYA_STATION.lat,
        SHIBUYA_STATION.lng,
        SHIBUYA_STATION.lat + 0.01,
        SHIBUYA_STATION.lng + 0.01
      )
    ).toBe("北東");

    expect(matchesBudgetFilter("PRICE_LEVEL_INEXPENSIVE", "budget")).toBe(true);
    expect(matchesBudgetFilter("PRICE_LEVEL_EXPENSIVE", "budget")).toBe(false);
    expect(matchesBudgetFilter("PRICE_LEVEL_MODERATE", "moderate")).toBe(true);
    expect(matchesBudgetFilter("PRICE_LEVEL_VERY_EXPENSIVE", "upscale")).toBe(true);

    const res = filterAndSortPlaces(SAMPLE_PLACES, SHIBUYA_STATION, {
      sortBy: "bayesian",
      openNowOnly: false,
      budgetFilter: "budget",
      minReviewCount: 0,
    });
    expect(res.items.every((p) => p.priceLevel === "PRICE_LEVEL_INEXPENSIVE")).toBe(
      true
    );
    expect(buildShareText(res.items[0])).toContain("【GourmetRadar】");
    expect(buildShareText(res.items[0])).toContain("徒歩");

    const pick1 = pickKoharuRecommendation(res.items, [], () => 0);
    expect(pick1).not.toBeNull();
    const pick2 = pickKoharuRecommendation(res.items, [pick1!.id], () => 0);
    expect(pick2?.id).not.toBe(pick1?.id);
  });
});
