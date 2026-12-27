import { detectMajorChain } from "./chains";
import { evaluateOpeningStatus } from "./hours";
import { generateKoharuComment } from "./koharuComment";
import type {
  BudgetFilter,
  Coordinates,
  MinReviewCount,
  PlaceItem,
  PriceLevel,
  RankedPlace,
  SceneMode,
  SortOption,
} from "./types";

const EARTH_RADIUS_METERS = 6_371_000;
const DEFAULT_FALLBACK_MEAN_RATING = 3.8;
const CHAIN_SCORE_PENALTY = 0.22;

export interface SceneConfig {
  mode: SceneMode;
  label: string;
  emoji: string;
  description: string;
  defaultRadius: number;
  bayesianM: number;
  defaultOpenNowOnly: boolean;
  defaultExcludeChains: boolean;
  defaultParkingOnly: boolean;
  defaultGoodForChildrenOnly: boolean;
  defaultMinReviewCount: MinReviewCount;
  defaultSortBy: SortOption;
}

export const SCENE_CONFIGS: Record<SceneMode, SceneConfig> = {
  standard: {
    mode: "standard",
    label: "標準",
    emoji: "⚖️",
    description: "半径1km・バランス重視（m=30）",
    defaultRadius: 1000,
    bayesianM: 30,
    defaultOpenNowOnly: false,
    defaultExcludeChains: false,
    defaultParkingOnly: false,
    defaultGoodForChildrenOnly: false,
    defaultMinReviewCount: 0,
    defaultSortBy: "bayesian",
  },
  solo: {
    mode: "solo",
    label: "一人飯",
    emoji: "🍜",
    description: "半径500m・営業中優先・安くて近い店を加点（m=20）",
    defaultRadius: 500,
    bayesianM: 20,
    defaultOpenNowOnly: true,
    defaultExcludeChains: false,
    defaultParkingOnly: false,
    defaultGoodForChildrenOnly: false,
    defaultMinReviewCount: 0,
    defaultSortBy: "bayesian",
  },
  family_car: {
    mode: "family_car",
    label: "車・家族",
    emoji: "🚗",
    description: "半径3km・口コミ30件以上・駐車場＆子連れOKを加点（m=30）",
    defaultRadius: 3000,
    bayesianM: 30,
    defaultOpenNowOnly: false,
    defaultExcludeChains: false,
    defaultParkingOnly: false,
    defaultGoodForChildrenOnly: false,
    defaultMinReviewCount: 30,
    defaultSortBy: "bayesian",
  },
  business_local: {
    mode: "business_local",
    label: "出張・名物",
    emoji: "💼",
    description: "半径2km・チェーン除外ON・高信頼度の地元名店重視（m=50）",
    defaultRadius: 2000,
    bayesianM: 50,
    defaultOpenNowOnly: false,
    defaultExcludeChains: true,
    defaultParkingOnly: false,
    defaultGoodForChildrenOnly: false,
    defaultMinReviewCount: 30,
    defaultSortBy: "bayesian",
  },
};

export const SCENE_OPTIONS: SceneConfig[] = [
  SCENE_CONFIGS.standard,
  SCENE_CONFIGS.solo,
  SCENE_CONFIGS.family_car,
  SCENE_CONFIGS.business_local,
];

/**
 * 信頼度リスク判定（★4.7以上だが口コミ20件未満）
 */
export function isLowSampleRiskPlace(
  rating: number | null,
  userRatingCount: number
): boolean {
  return rating !== null && rating >= 4.7 && userRatingCount < 20;
}

/**
 * ベイズ平均（重み付き信頼度スコア）を計算する。
 * score = (v / (v + m)) * R + (m / (v + m)) * C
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
 * 食べログ風の「個人名店重視」グルメスコア（Google評価スケール）を計算する。
 */
export function calculateGourmetScore(
  rating: number,
  count: number,
  meanRating: number,
  options?: { m?: number; isChain?: boolean }
): number {
  const safeCount = Number.isFinite(count) && count > 0 ? count : 0;
  const effectiveCount =
    safeCount <= 100
      ? safeCount
      : Math.min(260, 100 + Math.log10(safeCount / 100 + 1) * 120);

  let score = calculateBayesianScore(
    rating,
    effectiveCount,
    meanRating,
    options?.m ?? 30
  );

  if (options?.isChain) {
    score -= CHAIN_SCORE_PENALTY;
  } else if (safeCount > 2500) {
    const excessPenalty = Math.min(0.08, Math.log10(safeCount / 2500) * 0.08);
    score -= excessPenalty;
  }

  return Math.max(1.0, Math.min(5.0, score));
}

/**
 * シーン別のスコア補正を加えた最終おすすめスコアを算出する。
 */
export function calculateSceneScore(params: {
  scene: SceneMode;
  gourmetScore: number;
  bayesianScore: number;
  userRatingCount: number;
  distanceMeters: number;
  priceLevel: PriceLevel | null;
  isMajorChain: boolean;
  isLowSampleRisk: boolean;
  hasParking: boolean;
  goodForChildren: boolean;
  reservable: boolean;
  openingStatusType: "OPEN" | "CLOSING_SOON" | "CLOSED" | "UNKNOWN";
}): number {
  let score = params.gourmetScore;

  switch (params.scene) {
    case "standard": {
      if (params.openingStatusType === "CLOSING_SOON") score -= 0.04;
      break;
    }
    case "solo": {
      // 価格帯が安め＋近い店を加点
      if (params.priceLevel === "PRICE_LEVEL_INEXPENSIVE") score += 0.18;
      else if (params.priceLevel === "PRICE_LEVEL_MODERATE") score += 0.05;
      else if (
        params.priceLevel === "PRICE_LEVEL_EXPENSIVE" ||
        params.priceLevel === "PRICE_LEVEL_VERY_EXPENSIVE"
      ) {
        score -= 0.12;
      }

      if (params.distanceMeters <= 300) score += 0.16;
      else if (params.distanceMeters <= 500) score += 0.08;

      if (params.openingStatusType === "OPEN") score += 0.06;
      else if (params.openingStatusType === "CLOSING_SOON") score -= 0.08;
      break;
    }
    case "family_car": {
      // 駐車場あり・子連れOKを大きく加点
      if (params.hasParking) score += 0.3;
      if (params.goodForChildren) score += 0.25;
      if (params.reservable) score += 0.08;
      break;
    }
    case "business_local": {
      // 評価×口コミ数の信頼度を強く重視、チェーン＆低件数リスクを減点
      score = params.bayesianScore;
      if (params.userRatingCount >= 300) score += 0.14;
      else if (params.userRatingCount >= 100) score += 0.08;
      if (params.isMajorChain) score -= 0.35;
      if (params.isLowSampleRisk) score -= 0.25;
      break;
    }
  }

  return score;
}

/**
 * 食べログの点数感覚（3.05=標準 / 3.50=名店帯 / 3.70+=超名店）に換算した
 * 独自「グルメ指数」（2.90〜4.20）を算出する。
 */
export function calculateGourmetIndex(
  gourmetScore: number,
  count: number
): number {
  const safeScore = Number.isFinite(gourmetScore)
    ? gourmetScore
    : DEFAULT_FALLBACK_MEAN_RATING;
  const delta = safeScore - 3.65;

  let index =
    delta <= 0
      ? 3.05 + delta * 0.25
      : 3.05 + delta * 0.45 + Math.pow(delta, 1.8) * 0.22;

  if (count < 15 && index > 3.38) {
    index = 3.38 + (index - 3.38) * 0.25;
  } else if (count < 30 && index > 3.48) {
    index = 3.48 + (index - 3.48) * 0.45;
  }

  const clamped = Math.max(2.9, Math.min(4.2, index));
  return Math.round(clamped * 100) / 100;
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
    .filter(
      (r): r is number => typeof r === "number" && Number.isFinite(r) && r > 0
    );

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
 * 距離（メートル）から徒歩分数（80m/分・最低1分）を算出する。
 */
export function calculateWalkingMinutes(meters: number): number {
  if (!Number.isFinite(meters) || meters <= 0) return 1;
  return Math.max(1, Math.ceil(meters / 80));
}

const COMPASS_LABELS = ["北", "北東", "東", "南東", "南", "南西", "西", "北西"] as const;

/**
 * 出発地 (lat1, lng1) から目的地 (lat2, lng2) への8方位（日本語）を算出する。
 */
export function calculateCompassDirection(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): string {
  const dist = calculateDistanceMeters(lat1, lng1, lat2, lng2);
  if (!Number.isFinite(dist) || dist < 10) return "";

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const dLambda = toRad(lng2 - lng1);

  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  const bearingDeg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  const index = Math.round(bearingDeg / 45) % 8;
  return COMPASS_LABELS[index];
}

/**
 * 予算帯フィルタに一致するか判定する。
 */
export function matchesBudgetFilter(
  priceLevel: PriceLevel | null | undefined,
  budget: BudgetFilter
): boolean {
  if (budget === "all") return true;
  if (!priceLevel) return false;
  switch (budget) {
    case "budget":
      return (
        priceLevel === "PRICE_LEVEL_FREE" ||
        priceLevel === "PRICE_LEVEL_INEXPENSIVE"
      );
    case "moderate":
      return priceLevel === "PRICE_LEVEL_MODERATE";
    case "upscale":
      return (
        priceLevel === "PRICE_LEVEL_EXPENSIVE" ||
        priceLevel === "PRICE_LEVEL_VERY_EXPENSIVE"
      );
  }
}

/**
 * LINE・SNS共有用の整形テキストを生成する。
 */
export function buildShareText(place: RankedPlace): string {
  const ratingText =
    place.rating !== null
      ? `Google ★${place.rating.toFixed(1)} (${place.userRatingCount}件)`
      : "Google 評価なし";
  const dir = place.compassDirection ? `・${place.compassDirection}` : "";
  const distText = `${formatDistance(place.distanceMeters)}（徒歩${place.walkingMinutes}分${dir}）`;
  return [
    `【GourmetRadar】${place.name}`,
    `独自グルメ指数 ${place.gourmetIndex.toFixed(2)} / ${ratingText}`,
    `距離: ${distText}`,
    `こはる: ${place.koharuComment}`,
    place.googleMapsUri,
  ].join("\n");
}

/**
 * 迷ったときの「こはるにおまかせ」1軒ピックアップ。
 * 営業中（OPEN > CLOSING_SOON > その他）の上位候補から、直前と重複しないよう選ぶ。
 */
export function pickKoharuRecommendation(
  items: RankedPlace[],
  excludeIds: string[] = [],
  randomFn: () => number = Math.random
): RankedPlace | null {
  if (items.length === 0) return null;

  const openCandidates = items.filter(
    (p) =>
      p.openingStatus.status === "OPEN" ||
      p.openingStatus.status === "CLOSING_SOON"
  );
  const basePool = openCandidates.length > 0 ? openCandidates : items;
  const topPool = basePool.slice(0, Math.min(8, basePool.length));

  const excludeSet = new Set(excludeIds);
  const freshPool = topPool.filter((p) => !excludeSet.has(p.id));
  const finalPool = freshPool.length > 0 ? freshPool : topPool;

  // 上位ほど選ばれやすい重み付きランダム
  const weights = finalPool.map((_, idx) => Math.max(1, finalPool.length - idx));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let target = randomFn() * totalWeight;
  for (let i = 0; i < finalPool.length; i++) {
    target -= weights[i];
    if (target <= 0) return finalPool[i];
  }
  return finalPool[0];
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
export function formatPriceLevel(
  priceLevel: PriceLevel | null | undefined
): string | null {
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
 * 食べログ査定用の Google 検索 URL を生成する。
 */
export function buildTabelogSearchUrl(name: string, address: string): string {
  const query = `食べログ ${name} ${address}`.trim();
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

/**
 * 店舗周辺のコインパーキング検索 URL（Google マップ）を生成する。
 */
export function buildCoinParkingUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `コインパーキング ${lat},${lng}`
  )}`;
}

/**
 * 売り切れ・臨時休業の最新情報確認 URL（Google 検索）を生成する。
 */
export function buildLatestStatusSearchUrl(name: string): string {
  const query = `${name} 売り切れ OR 臨時休業`.trim();
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

export interface FilterAndSortOptions {
  scene?: SceneMode;
  sortBy: SortOption;
  openNowOnly: boolean;
  parkingOnly?: boolean;
  goodForChildrenOnly?: boolean;
  excludeChains?: boolean;
  budgetFilter?: BudgetFilter;
  minReviewCount: MinReviewCount;
  bayesianM?: number;
  now?: Date;
}

export interface FilterAndSortResult {
  items: RankedPlace[];
  meanRating: number;
  totalCount: number;
  excludedChainCount: number;
}

/**
 * クライアント側で API 再通信なしに距離・営業時間状態・シーン別スコア・こはる一言コメントを付与しフィルタ＆ソートする。
 */
export function filterAndSortPlaces(
  places: PlaceItem[],
  origin: Coordinates,
  options: FilterAndSortOptions
): FilterAndSortResult {
  const scene: SceneMode = options.scene ?? "standard";
  const sceneConfig = SCENE_CONFIGS[scene];
  const meanRating = calculateMeanRating(places);
  const m = options.bayesianM ?? sceneConfig.bayesianM;
  const excludeChains = options.excludeChains ?? false;
  const parkingOnly = options.parkingOnly ?? false;
  const goodForChildrenOnly = options.goodForChildrenOnly ?? false;
  const budgetFilter: BudgetFilter = options.budgetFilter ?? "all";
  const now = options.now ?? new Date();

  const enriched: RankedPlace[] = places.map((place) => {
    const distanceMeters = calculateDistanceMeters(
      origin.lat,
      origin.lng,
      place.location.lat,
      place.location.lng
    );
    const walkingMinutes = calculateWalkingMinutes(distanceMeters);
    const compassDirection = calculateCompassDirection(
      origin.lat,
      origin.lng,
      place.location.lat,
      place.location.lng
    );

    const { isChain: isMajorChain } = detectMajorChain(
      place.name,
      place.primaryTypeDisplayName
    );
    const isLowSampleRisk = isLowSampleRiskPlace(
      place.rating,
      place.userRatingCount
    );

    const openingHoursInfo =
      place.openingHours ??
      (place.openNow !== null
        ? { openNow: place.openNow, nextCloseTime: null, periods: [] }
        : null);
    const openingStatus = evaluateOpeningStatus(openingHoursInfo, now);

    const bayesianScore =
      place.rating !== null
        ? calculateBayesianScore(
            place.rating,
            place.userRatingCount,
            meanRating,
            m
          )
        : calculateBayesianScore(meanRating, 0, meanRating, m);

    const gourmetScore =
      place.rating !== null
        ? calculateGourmetScore(
            place.rating,
            place.userRatingCount,
            meanRating,
            { m, isChain: isMajorChain }
          )
        : calculateGourmetScore(meanRating, 0, meanRating, {
            m,
            isChain: isMajorChain,
          });

    const sceneScore = calculateSceneScore({
      scene,
      gourmetScore,
      bayesianScore,
      userRatingCount: place.userRatingCount,
      distanceMeters,
      priceLevel: place.priceLevel,
      isMajorChain,
      isLowSampleRisk,
      hasParking: place.parking?.hasParking === true,
      goodForChildren: place.goodForChildren === true,
      reservable: place.reservable === true,
      openingStatusType: openingStatus.status,
    });

    const gourmetIndex = calculateGourmetIndex(
      gourmetScore,
      place.userRatingCount
    );

    const koharuComment = generateKoharuComment({
      scene,
      openingStatus,
      isLowSampleRisk,
      isMajorChain,
      bayesianScore,
      userRatingCount: place.userRatingCount,
      distanceMeters,
      priceLevel: place.priceLevel,
      payment: place.payment,
      parking: place.parking,
      goodForChildren: place.goodForChildren,
      reservable: place.reservable,
    });

    return {
      ...place,
      distanceMeters,
      walkingMinutes,
      compassDirection,
      bayesianScore,
      sceneScore,
      gourmetScore,
      gourmetIndex,
      isLowSampleRisk,
      isMajorChain,
      openingStatus,
      koharuComment,
    };
  });

  let excludedChainCount = 0;
  const filtered = enriched.filter((place) => {
    if (excludeChains && place.isMajorChain) {
      excludedChainCount++;
      return false;
    }
    if (
      options.openNowOnly &&
      place.openingStatus.status !== "OPEN" &&
      place.openingStatus.status !== "CLOSING_SOON"
    ) {
      return false;
    }
    if (parkingOnly && place.parking?.hasParking !== true) {
      return false;
    }
    if (goodForChildrenOnly && place.goodForChildren !== true) {
      return false;
    }
    if (!matchesBudgetFilter(place.priceLevel, budgetFilter)) {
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
        if (b.sceneScore !== a.sceneScore) {
          return b.sceneScore - a.sceneScore;
        }
        if (b.bayesianScore !== a.bayesianScore) {
          return b.bayesianScore - a.bayesianScore;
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
        return b.sceneScore - a.sceneScore;
      }
    }
  });

  return {
    items: sorted,
    meanRating,
    totalCount: places.length,
    excludedChainCount,
  };
}
