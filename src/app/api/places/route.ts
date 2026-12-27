import { NextRequest, NextResponse } from "next/server";
import { generateMockPlaces } from "@/lib/mock-places";
import {
  GENRE_OPTIONS,
  type GenreKey,
  type OpeningHoursInfo,
  type OpeningHoursPeriod,
  type ParkingInfo,
  type PaymentInfo,
  type PlaceItem,
  type PlacesApiResponse,
  type PriceLevel,
  type RankPreference,
} from "@/lib/types";

const GOOGLE_PLACES_NEARBY_URL =
  "https://places.googleapis.com/v1/places:searchNearby";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * 基本 X-Goog-FieldMask (Enterprise SKU)
 * Place Details 個別追加呼び出しや places.reviews 取得は禁止。
 */
const BASE_PLACES_FIELD_MASK =
  "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.priceLevel,places.currentOpeningHours,places.googleMapsUri,places.primaryTypeDisplayName";

/**
 * 拡張 X-Goog-FieldMask (Atmosphere SKU: ENABLE_EXTENDED_FIELDS=true 時に結合)
 */
const EXTENDED_PLACES_FIELD_MASK =
  "places.paymentOptions,places.parkingOptions,places.goodForChildren,places.reservable";

/**
 * Google Places API (New) Table A Food & Drink 主カテゴリ定義（最大50件まで指定可能）
 */
const GENRE_INCLUDED_PRIMARY_TYPES: Record<GenreKey, string[]> = {
  all: [
    "restaurant",
    "ramen_restaurant",
    "noodle_shop",
    "sushi_restaurant",
    "japanese_izakaya_restaurant",
    "yakitori_restaurant",
    "yakiniku_restaurant",
    "japanese_restaurant",
    "tonkatsu_restaurant",
    "seafood_restaurant",
    "hot_pot_restaurant",
    "italian_restaurant",
    "pizza_restaurant",
    "french_restaurant",
    "western_restaurant",
    "steak_house",
    "hamburger_restaurant",
    "spanish_restaurant",
    "chinese_restaurant",
    "korean_restaurant",
    "japanese_curry_restaurant",
    "indian_restaurant",
    "thai_restaurant",
    "cafe",
    "coffee_shop",
    "bakery",
    "dessert_shop",
    "bar",
    "wine_bar",
    "pub",
  ],
  ramen: ["ramen_restaurant"],
  noodle: ["noodle_shop", "chinese_noodle_restaurant"],
  sushi: ["sushi_restaurant"],
  izakaya: ["japanese_izakaya_restaurant", "pub"],
  yakitori: ["yakitori_restaurant"],
  yakiniku: [
    "yakiniku_restaurant",
    "korean_barbecue_restaurant",
    "barbecue_restaurant",
  ],
  japanese: ["japanese_restaurant"],
  tonkatsu: ["tonkatsu_restaurant"],
  seafood: ["seafood_restaurant", "oyster_bar_restaurant"],
  hotpot: ["hot_pot_restaurant"],
  italian: ["italian_restaurant"],
  pizza: ["pizza_restaurant"],
  french: ["french_restaurant"],
  western: ["western_restaurant", "diner", "american_restaurant"],
  steak: ["steak_house", "bar_and_grill"],
  hamburger: ["hamburger_restaurant"],
  spanish: ["spanish_restaurant", "tapas_restaurant", "mediterranean_restaurant"],
  mexican: ["mexican_restaurant", "taco_restaurant", "burrito_restaurant"],
  chinese: [
    "chinese_restaurant",
    "dumpling_restaurant",
    "dim_sum_restaurant",
    "cantonese_restaurant",
    "taiwanese_restaurant",
  ],
  korean: ["korean_restaurant", "korean_barbecue_restaurant"],
  curry: [
    "japanese_curry_restaurant",
    "indian_restaurant",
    "north_indian_restaurant",
    "south_indian_restaurant",
    "sri_lankan_restaurant",
  ],
  ethnic: [
    "thai_restaurant",
    "vietnamese_restaurant",
    "indonesian_restaurant",
    "malaysian_restaurant",
    "asian_restaurant",
    "asian_fusion_restaurant",
  ],
  cafe: ["cafe", "coffee_shop", "coffee_roastery", "tea_house"],
  bakery: ["bakery", "bagel_shop", "sandwich_shop"],
  sweets: [
    "dessert_shop",
    "dessert_restaurant",
    "cake_shop",
    "pastry_shop",
    "ice_cream_shop",
    "donut_shop",
    "chocolate_shop",
  ],
  bar: [
    "bar",
    "wine_bar",
    "cocktail_bar",
    "lounge_bar",
    "sports_bar",
    "beer_garden",
  ],
  fine_dining: ["fine_dining_restaurant"],
  buffet: ["buffet_restaurant"],
  breakfast: ["breakfast_restaurant", "brunch_restaurant"],
  family_fast: ["family_restaurant", "fast_food_restaurant", "food_court"],
  healthy: [
    "salad_shop",
    "vegan_restaurant",
    "vegetarian_restaurant",
    "acai_shop",
    "soup_restaurant",
  ],
};

/**
 * 「すべて」検索時にファストフード・ファミレスで20件枠が埋まらないよう除外する主カテゴリ
 */
const ALL_GENRE_EXCLUDED_PRIMARY_TYPES = [
  "fast_food_restaurant",
  "family_restaurant",
  "food_court",
];

const VALID_GENRES = new Set<GenreKey>(GENRE_OPTIONS.map((g) => g.key));

interface GoogleOpeningPointRaw {
  day?: number;
  hour?: number;
  minute?: number;
}

interface GoogleOpeningPeriodRaw {
  open?: GoogleOpeningPointRaw;
  close?: GoogleOpeningPointRaw;
}

interface GooglePaymentOptionsRaw {
  acceptsCreditCards?: boolean;
  acceptsDebitCards?: boolean;
  acceptsCashOnly?: boolean;
  acceptsNfc?: boolean;
}

interface GoogleParkingOptionsRaw {
  freeParkingLot?: boolean;
  paidParkingLot?: boolean;
  freeStreetParking?: boolean;
  paidStreetParking?: boolean;
  valetParking?: boolean;
  freeGarageParking?: boolean;
  paidGarageParking?: boolean;
}

interface GooglePlaceRaw {
  id?: string;
  displayName?: { text?: string; languageCode?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  rating?: number;
  userRatingCount?: number;
  priceLevel?: PriceLevel;
  currentOpeningHours?: {
    openNow?: boolean;
    nextCloseTime?: string;
    periods?: GoogleOpeningPeriodRaw[];
  };
  paymentOptions?: GooglePaymentOptionsRaw;
  parkingOptions?: GoogleParkingOptionsRaw;
  goodForChildren?: boolean;
  reservable?: boolean;
  googleMapsUri?: string;
  primaryTypeDisplayName?: { text?: string; languageCode?: string };
}

interface GooglePlacesNearbyResponse {
  places?: GooglePlaceRaw[];
}

function parseNumber(value: string | null): number | null {
  if (value === null || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function isExtendedFieldsEnabled(): boolean {
  const raw = process.env.ENABLE_EXTENDED_FIELDS?.trim().toLowerCase();
  if (!raw) return true; // デフォルトは "true"
  return raw !== "false" && raw !== "0" && raw !== "off";
}

function normalizeOpeningHours(
  raw: GooglePlaceRaw["currentOpeningHours"]
): OpeningHoursInfo | null {
  if (!raw) return null;

  const periods: OpeningHoursPeriod[] = (raw.periods ?? [])
    .filter(
      (p): p is { open: Required<GoogleOpeningPointRaw>; close?: GoogleOpeningPointRaw } =>
        typeof p.open?.day === "number" &&
        typeof p.open?.hour === "number" &&
        typeof p.open?.minute === "number"
    )
    .map((p) => {
      const normalized: OpeningHoursPeriod = {
        open: {
          day: p.open.day,
          hour: p.open.hour,
          minute: p.open.minute,
        },
      };
      if (
        typeof p.close?.day === "number" &&
        typeof p.close?.hour === "number" &&
        typeof p.close?.minute === "number"
      ) {
        normalized.close = {
          day: p.close.day,
          hour: p.close.hour,
          minute: p.close.minute,
        };
      }
      return normalized;
    });

  return {
    openNow: typeof raw.openNow === "boolean" ? raw.openNow : null,
    nextCloseTime:
      typeof raw.nextCloseTime === "string" && raw.nextCloseTime.length > 0
        ? raw.nextCloseTime
        : null,
    periods,
  };
}

function normalizePaymentOptions(
  raw: GooglePaymentOptionsRaw | undefined
): PaymentInfo | null {
  if (!raw) return null;
  const cashOnly =
    typeof raw.acceptsCashOnly === "boolean" ? raw.acceptsCashOnly : null;
  const acceptsCreditCards =
    typeof raw.acceptsCreditCards === "boolean"
      ? raw.acceptsCreditCards
      : null;
  const acceptsNfc =
    typeof raw.acceptsNfc === "boolean" ? raw.acceptsNfc : null;

  if (cashOnly === null && acceptsCreditCards === null && acceptsNfc === null) {
    return null;
  }

  return { cashOnly, acceptsCreditCards, acceptsNfc };
}

function normalizeParkingOptions(
  raw: GoogleParkingOptionsRaw | undefined
): ParkingInfo | null {
  if (!raw) return null;
  const freeParking =
    raw.freeParkingLot === true ||
    raw.freeGarageParking === true ||
    raw.freeStreetParking === true
      ? true
      : raw.freeParkingLot === false &&
          raw.freeGarageParking === false &&
          raw.freeStreetParking === false
        ? false
        : null;

  const paidParking =
    raw.paidParkingLot === true ||
    raw.paidGarageParking === true ||
    raw.paidStreetParking === true ||
    raw.valetParking === true
      ? true
      : raw.paidParkingLot === false &&
          raw.paidGarageParking === false &&
          raw.paidStreetParking === false
        ? false
        : null;

  const anyTrue = freeParking === true || paidParking === true;
  const values = Object.values(raw).filter((v) => typeof v === "boolean");
  if (values.length === 0) return null;

  return {
    hasParking: anyTrue ? true : values.every((v) => v === false) ? false : null,
    freeParking,
    paidParking,
  };
}

function normalizeGooglePlace(
  raw: GooglePlaceRaw,
  extendedEnabled: boolean
): PlaceItem | null {
  const lat = raw.location?.latitude;
  const lng = raw.location?.longitude;
  if (
    !raw.id ||
    typeof lat !== "number" ||
    typeof lng !== "number" ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng)
  ) {
    return null;
  }

  const name = raw.displayName?.text?.trim() || "名称不明の店舗";
  const address = raw.formattedAddress?.trim() || "";
  const fallbackMapsUri = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${name} ${address}`
  )}`;
  const openingHours = normalizeOpeningHours(raw.currentOpeningHours);

  return {
    id: raw.id,
    name,
    address,
    location: { lat, lng },
    rating:
      typeof raw.rating === "number" && Number.isFinite(raw.rating)
        ? raw.rating
        : null,
    userRatingCount:
      typeof raw.userRatingCount === "number" &&
      Number.isFinite(raw.userRatingCount) &&
      raw.userRatingCount >= 0
        ? Math.floor(raw.userRatingCount)
        : 0,
    priceLevel: raw.priceLevel ?? null,
    openNow: openingHours?.openNow ?? null,
    openingHours,
    payment: extendedEnabled ? normalizePaymentOptions(raw.paymentOptions) : null,
    parking: extendedEnabled ? normalizeParkingOptions(raw.parkingOptions) : null,
    goodForChildren:
      extendedEnabled && typeof raw.goodForChildren === "boolean"
        ? raw.goodForChildren
        : null,
    reservable:
      extendedEnabled && typeof raw.reservable === "boolean"
        ? raw.reservable
        : null,
    googleMapsUri: raw.googleMapsUri || fallbackMapsUri,
    primaryTypeDisplayName: raw.primaryTypeDisplayName?.text?.trim() || null,
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const lat = parseNumber(searchParams.get("lat"));
  const lng = parseNumber(searchParams.get("lng"));

  if (lat === null || lat < -90 || lat > 90) {
    return NextResponse.json(
      { error: "有効な緯度 (lat: -90〜90) を指定してください。" },
      { status: 400 }
    );
  }

  if (lng === null || lng < -180 || lng > 180) {
    return NextResponse.json(
      { error: "有効な経度 (lng: -180〜180) を指定してください。" },
      { status: 400 }
    );
  }

  const rawRadius = parseNumber(searchParams.get("radius")) ?? 1000;
  if (rawRadius < 300 || rawRadius > 3000) {
    return NextResponse.json(
      { error: "検索半径 (radius) は 300〜3000m の範囲で指定してください。" },
      { status: 400 }
    );
  }
  const radius = Math.round(rawRadius);

  const rawGenre = (searchParams.get("genre") || "all") as GenreKey;
  if (!VALID_GENRES.has(rawGenre)) {
    return NextResponse.json(
      { error: `無効なジャンルが指定されました: ${rawGenre}` },
      { status: 400 }
    );
  }
  const genre: GenreKey = rawGenre;

  const rawRankPref = (
    searchParams.get("rankPreference") || "POPULARITY"
  ).toUpperCase();
  if (rawRankPref !== "POPULARITY" && rawRankPref !== "DISTANCE") {
    return NextResponse.json(
      {
        error:
          'rankPreference は "POPULARITY" または "DISTANCE" を指定してください。',
      },
      { status: 400 }
    );
  }
  const rankPreference: RankPreference = rawRankPref;

  const extendedFieldsEnabled = isExtendedFieldsEnabled();
  const fieldMask = extendedFieldsEnabled
    ? `${BASE_PLACES_FIELD_MASK},${EXTENDED_PLACES_FIELD_MASK}`
    : BASE_PLACES_FIELD_MASK;

  const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
  const isMockMode = !apiKey || apiKey.toUpperCase() === "MOCK";

  if (isMockMode) {
    const mockPlaces = generateMockPlaces({
      lat,
      lng,
      radius,
      genre,
      rankPreference,
      extendedFieldsEnabled,
    });

    const responseBody: PlacesApiResponse = {
      mode: "mock",
      extendedFieldsEnabled,
      places: mockPlaces,
      fetchedAt: new Date().toISOString(),
      query: { lat, lng, radius, genre, rankPreference },
    };

    return NextResponse.json(responseBody, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  }

  try {
    const requestBody: Record<string, unknown> = {
      includedPrimaryTypes: GENRE_INCLUDED_PRIMARY_TYPES[genre],
      maxResultCount: 20,
      languageCode: "ja",
      rankPreference,
      locationRestriction: {
        circle: {
          center: {
            latitude: lat,
            longitude: lng,
          },
          radius,
        },
      },
    };

    if (genre === "all") {
      requestBody.excludedPrimaryTypes = ALL_GENRE_EXCLUDED_PRIMARY_TYPES;
    }

    const upstreamResponse = await fetch(GOOGLE_PLACES_NEARBY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": fieldMask,
      },
      body: JSON.stringify(requestBody),
      cache: "no-store",
    });

    if (!upstreamResponse.ok) {
      const errorText = await upstreamResponse.text().catch(() => "");
      console.error(
        "[GourmetRadar] Google Places API error:",
        upstreamResponse.status,
        errorText.slice(0, 300)
      );
      return NextResponse.json(
        {
          error:
            "周辺飲食店の取得に失敗しました。APIキー設定やクォータを確認してください。",
          upstreamStatus: upstreamResponse.status,
        },
        { status: 502 }
      );
    }

    const data = (await upstreamResponse.json()) as GooglePlacesNearbyResponse;
    const places = (data.places ?? [])
      .map((raw) => normalizeGooglePlace(raw, extendedFieldsEnabled))
      .filter((item): item is PlaceItem => item !== null);

    const responseBody: PlacesApiResponse = {
      mode: "live",
      extendedFieldsEnabled,
      places,
      fetchedAt: new Date().toISOString(),
      query: { lat, lng, radius, genre, rankPreference },
    };

    return NextResponse.json(responseBody, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[GourmetRadar] Places proxy unexpected error:", error);
    return NextResponse.json(
      { error: "飲食店検索中にネットワークエラーが発生しました。" },
      { status: 500 }
    );
  }
}
