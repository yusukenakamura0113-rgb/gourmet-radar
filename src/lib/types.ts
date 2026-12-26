export type GenreKey =
  | "all"
  | "ramen"
  | "cafe"
  | "izakaya"
  | "japanese"
  | "western"
  | "yakiniku"
  | "sushi";

export type RankPreference = "POPULARITY" | "DISTANCE";

export type SortOption = "bayesian" | "rating" | "reviews" | "distance";

export type MinReviewCount = 0 | 10 | 30 | 100;

export type PriceLevel =
  | "PRICE_LEVEL_UNSPECIFIED"
  | "PRICE_LEVEL_FREE"
  | "PRICE_LEVEL_INEXPENSIVE"
  | "PRICE_LEVEL_MODERATE"
  | "PRICE_LEVEL_EXPENSIVE"
  | "PRICE_LEVEL_VERY_EXPENSIVE";

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface PlaceItem {
  id: string;
  name: string;
  address: string;
  location: Coordinates;
  rating: number | null;
  userRatingCount: number;
  priceLevel: PriceLevel | null;
  openNow: boolean | null;
  googleMapsUri: string;
  primaryTypeDisplayName: string | null;
}

export interface RankedPlace extends PlaceItem {
  bayesianScore: number;
  distanceMeters: number;
}

export interface PlacesApiResponse {
  mode: "live" | "mock";
  places: PlaceItem[];
  fetchedAt: string;
  query: {
    lat: number;
    lng: number;
    radius: number;
    genre: GenreKey;
    rankPreference: RankPreference;
  };
}

export interface GenreOption {
  key: GenreKey;
  label: string;
  emoji: string;
}

export const GENRE_OPTIONS: GenreOption[] = [
  { key: "all", label: "すべて", emoji: "🍽️" },
  { key: "ramen", label: "ラーメン", emoji: "🍜" },
  { key: "cafe", label: "カフェ", emoji: "☕" },
  { key: "izakaya", label: "居酒屋", emoji: "🏮" },
  { key: "japanese", label: "和食", emoji: "🍱" },
  { key: "western", label: "洋食", emoji: "🍝" },
  { key: "yakiniku", label: "焼肉", emoji: "🥩" },
  { key: "sushi", label: "寿司", emoji: "🍣" },
];

export const RADIUS_OPTIONS: { value: number; label: string }[] = [
  { value: 500, label: "500m" },
  { value: 1000, label: "1km" },
  { value: 2000, label: "2km" },
  { value: 3000, label: "3km" },
];

export const MIN_REVIEW_OPTIONS: { value: MinReviewCount; label: string }[] = [
  { value: 0, label: "すべて" },
  { value: 10, label: "10件以上" },
  { value: 30, label: "30件以上" },
  { value: 100, label: "100件以上" },
];

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "bayesian", label: "おすすめ順" },
  { value: "rating", label: "星評価順" },
  { value: "reviews", label: "口コミ数順" },
  { value: "distance", label: "近い順" },
];

export interface PresetArea {
  id: string;
  label: string;
  sublabel: string;
  coords: Coordinates;
}

export const PRESET_AREAS: PresetArea[] = [
  {
    id: "shibuya",
    label: "渋谷駅",
    sublabel: "東京都渋谷区",
    coords: { lat: 35.658034, lng: 139.701636 },
  },
  {
    id: "shinjuku",
    label: "新宿駅",
    sublabel: "東京都新宿区",
    coords: { lat: 35.689592, lng: 139.700413 },
  },
  {
    id: "tokyo",
    label: "東京駅",
    sublabel: "東京都千代田区",
    coords: { lat: 35.681236, lng: 139.767125 },
  },
  {
    id: "umeda",
    label: "梅田・大阪駅",
    sublabel: "大阪府大阪市",
    coords: { lat: 34.702485, lng: 135.495951 },
  },
  {
    id: "hakata",
    label: "博多駅",
    sublabel: "福岡県福岡市",
    coords: { lat: 33.590184, lng: 130.420685 },
  },
  {
    id: "sapporo",
    label: "札幌駅",
    sublabel: "北海道札幌市",
    coords: { lat: 43.068661, lng: 141.350755 },
  },
];
