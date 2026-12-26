import { NextRequest, NextResponse } from "next/server";
import { generateMockPlaces } from "@/lib/mock-places";
import type {
  GenreKey,
  PlaceItem,
  PlacesApiResponse,
  PriceLevel,
  RankPreference,
} from "@/lib/types";

const GOOGLE_PLACES_NEARBY_URL =
  "https://places.googleapis.com/v1/places:searchNearby";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Google Places API (New) フィールドマスク（厳密限定）
 * Place Details の追加呼び出しや reviews の取得は禁止。
 */
const PLACES_FIELD_MASK =
  "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.priceLevel,places.currentOpeningHours.openNow,places.googleMapsUri,places.primaryTypeDisplayName";

const GENRE_INCLUDED_PRIMARY_TYPES: Record<GenreKey, string[]> = {
  all: [
    "restaurant",
    "cafe",
    "coffee_shop",
    "ramen_restaurant",
    "sushi_restaurant",
    "japanese_restaurant",
    "bar",
    "pub",
    "italian_restaurant",
    "french_restaurant",
    "steak_house",
    "barbecue_restaurant",
  ],
  ramen: ["ramen_restaurant"],
  cafe: ["cafe", "coffee_shop"],
  izakaya: ["bar", "pub"],
  japanese: ["japanese_restaurant"],
  western: [
    "italian_restaurant",
    "french_restaurant",
    "american_restaurant",
    "hamburger_restaurant",
    "steak_house",
  ],
  yakiniku: ["barbecue_restaurant", "steak_house", "korean_restaurant"],
  sushi: ["sushi_restaurant"],
};

const VALID_GENRES = new Set<GenreKey>([
  "all",
  "ramen",
  "cafe",
  "izakaya",
  "japanese",
  "western",
  "yakiniku",
  "sushi",
]);

interface GooglePlaceRaw {
  id?: string;
  displayName?: { text?: string; languageCode?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  rating?: number;
  userRatingCount?: number;
  priceLevel?: PriceLevel;
  currentOpeningHours?: { openNow?: boolean };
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

function normalizeGooglePlace(raw: GooglePlaceRaw): PlaceItem | null {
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
    openNow:
      typeof raw.currentOpeningHours?.openNow === "boolean"
        ? raw.currentOpeningHours.openNow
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

  const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
  const isMockMode = !apiKey || apiKey.toUpperCase() === "MOCK";

  if (isMockMode) {
    const mockPlaces = generateMockPlaces({
      lat,
      lng,
      radius,
      genre,
      rankPreference,
    });

    const responseBody: PlacesApiResponse = {
      mode: "mock",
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
    const upstreamResponse = await fetch(GOOGLE_PLACES_NEARBY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": PLACES_FIELD_MASK,
      },
      body: JSON.stringify({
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
      }),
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
      .map(normalizeGooglePlace)
      .filter((item): item is PlaceItem => item !== null);

    const responseBody: PlacesApiResponse = {
      mode: "live",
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
