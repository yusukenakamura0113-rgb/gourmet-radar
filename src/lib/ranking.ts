import type {
  Coordinates,
  MinReviewCount,
  PlaceItem,
  PriceLevel,
  RankedPlace,
  SortOption,
} from "./types";

const EARTH_RADIUS_METERS = 6_371_000;
const DEFAULT_FALLBACK_MEAN_RATING = 3.8;

/**
 * ベイズ平均（重み付き信頼度スコア）を計算する。
 * score = (v / (v + m)) * R + (m / (v + m)) * C
 *
 * @param rating 店舗の平均星評価 (R)
 * @param count 口コミ件数 (v)
 * @param meanRating 母集団（検索結果）の平均星評価 (C)
 * @param m 事前重み定数（デフォルト: 30）
 */
export function calculateBayesianScore(
  rating: number,
  count: number,
  meanRating: number,
  m = 30
): number {
  const safeMean = Number.isFinite(meanRating)
    ? meanRating
    : DEFAULT_FALLBACK_MEAN_RATING;
  const safeCount = Number.isFinite(count) && count > 0 ? count : 0;
  const safeM = Number.isFinite(m) && m >= 0 ? m : 30;

  if (!Number.isFinite(rating) || safeCount === 0) {
    return safeMean;
  }

  const denominator = safeCount + safeM;
  if (denominator === 0) {
    return safeMean;
  }

  return (safeCount / denominator) * rating + (safeM / denominator) * safeMean;
}

/**
 * 店舗一覧から評価値がある店舗の算術平均を算出する。
 */
export function calculateMeanRating(
  places: Pick<PlaceItem, "rating">[],
  fallbackMean = DEFAULT_FALLBACK_MEAN_RATING
): number {
  const rated = places
    .map((p) => p.rating)
    .filter((r): r is number => typeof r === "number" && Number.isFinite(r) && r > 0);

  if (rated.length === 0) {
    return fallbackMean;
  }

  const sum = rated.reduce((acc, value) => acc + value, 0);
  return sum / rated.length;
}

/**
 * Haversine 公式で 2 点間の直線距離（メートル）を算出する。
 */
export function calculateDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const radLat1 = toRad(lat1);
  const radLat2 = toRad(lat2);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(radLat1) *
      Math.cos(radLat2) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
}

/**
 * 距離（メートル）を人間が読みやすい文字列（m / km）へ変換する。
 */
export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) {
    return "-";
  }
  if (meters < 1000) {
    return `${Math.round(meters)}m`;
  }
  return `${(meters / 1000).toFixed(1)}km`;
}

/**
 * Google Places API の priceLevel を「¥〜¥¥¥¥」表記に変換する。
 */
export function formatPriceLevel(priceLevel: PriceLevel | null | undefined): string | null {
  switch (priceLevel) {
    case "PRICE_LEVEL_FREE":
      return "無料";
    case "PRICE_LEVEL_INEXPENSIVE":
      return "¥";
    case "PRICE_LEVEL_MODERATE":
      return "¥¥";
    case "PRICE_LEVEL_EXPENSIVE":
      return "¥¥¥";
    case "PRICE_LEVEL_VERY_EXPENSIVE":
      return "¥¥¥¥";
    default:
      return null;
  }
}

/**
 * 食べログ検索用の補助 Google 検索 URL を生成する。
 */
export function buildTabelogSearchUrl(name: string, address: string): string {
  const query = `食べログ ${name} ${address}`.trim();
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

export interface FilterAndSortOptions {
  sortBy: SortOption;
  openNowOnly: boolean;
  minReviewCount: MinReviewCount;
  bayesianM?: number;
}

export interface FilterAndSortResult {
  items: RankedPlace[];
  meanRating: number;
  totalCount: number;
}

/**
 * クライアント側で API 再通信なしに距離算出・ベイズスコア付与・フィルタ・ソートを行う。
 */
export function filterAndSortPlaces(
  places: PlaceItem[],
  origin: Coordinates,
  options: FilterAndSortOptions
): FilterAndSortResult {
  const meanRating = calculateMeanRating(places);
  const m = options.bayesianM ?? 30;

  const enriched: RankedPlace[] = places.map((place) => {
    const distanceMeters = calculateDistanceMeters(
      origin.lat,
      origin.lng,
      place.location.lat,
      place.location.lng
    );

    const bayesianScore =
      place.rating !== null
        ? calculateBayesianScore(place.rating, place.userRatingCount, meanRating, m)
        : calculateBayesianScore(meanRating, 0, meanRating, m);

    return {
      ...place,
      distanceMeters,
      bayesianScore,
    };
  });

  const filtered = enriched.filter((place) => {
    if (options.openNowOnly && place.openNow !== true) {
      return false;
    }
    if (place.userRatingCount < options.minReviewCount) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (options.sortBy) {
      case "bayesian": {
        if (b.bayesianScore !== a.bayesianScore) {
          return b.bayesianScore - a.bayesianScore;
        }
        if (b.userRatingCount !== a.userRatingCount) {
          return b.userRatingCount - a.userRatingCount;
        }
        return a.distanceMeters - b.distanceMeters;
      }
      case "rating": {
        const ratingA = a.rating ?? -1;
        const ratingB = b.rating ?? -1;
        if (ratingB !== ratingA) {
          return ratingB - ratingA;
        }
        if (b.userRatingCount !== a.userRatingCount) {
          return b.userRatingCount - a.userRatingCount;
        }
        return a.distanceMeters - b.distanceMeters;
      }
      case "reviews": {
        if (b.userRatingCount !== a.userRatingCount) {
          return b.userRatingCount - a.userRatingCount;
        }
        return (b.rating ?? -1) - (a.rating ?? -1);
      }
      case "distance": {
        if (a.distanceMeters !== b.distanceMeters) {
          return a.distanceMeters - b.distanceMeters;
        }
        return b.bayesianScore - a.bayesianScore;
      }
    }
  });

  return {
    items: sorted,
    meanRating,
    totalCount: places.length,
  };
}
