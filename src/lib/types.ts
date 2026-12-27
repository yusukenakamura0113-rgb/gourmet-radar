export type GenreKey =
  | "all"
  | "ramen"
  | "noodle"
  | "sushi"
  | "izakaya"
  | "yakitori"
  | "yakiniku"
  | "japanese"
  | "tonkatsu"
  | "seafood"
  | "hotpot"
  | "italian"
  | "pizza"
  | "french"
  | "western"
  | "steak"
  | "hamburger"
  | "spanish"
  | "mexican"
  | "chinese"
  | "korean"
  | "curry"
  | "ethnic"
  | "cafe"
  | "bakery"
  | "sweets"
  | "bar"
  | "fine_dining"
  | "buffet"
  | "breakfast"
  | "family_fast"
  | "healthy";

export type GenreCategoryKey =
  | "all"
  | "japanese"
  | "western"
  | "asian"
  | "cafe_sweets"
  | "scene";

export type SceneMode = "standard" | "solo" | "family_car" | "business_local";

export type RankPreference = "POPULARITY" | "DISTANCE";

export type SortOption = "bayesian" | "rating" | "reviews" | "distance";

export type MinReviewCount = 0 | 10 | 30 | 100;

export type BudgetFilter = "all" | "budget" | "moderate" | "upscale";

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

export interface OpeningHoursPoint {
  day: number; // 0 (Sun) - 6 (Sat)
  hour: number; // 0 - 23
  minute: number; // 0 - 59
}

export interface OpeningHoursPeriod {
  open: OpeningHoursPoint;
  close?: OpeningHoursPoint;
}

export interface OpeningHoursInfo {
  openNow: boolean | null;
  nextCloseTime: string | null;
  periods: OpeningHoursPeriod[];
}

export type OpeningStatusType = "OPEN" | "CLOSING_SOON" | "CLOSED" | "UNKNOWN";

export interface OpeningStatusResult {
  status: OpeningStatusType;
  minutesUntilClose: number | null;
  nextCloseTimeJst: string | null;
}

export interface PaymentInfo {
  cashOnly: boolean | null;
  acceptsCreditCards: boolean | null;
  acceptsNfc: boolean | null;
}

export interface ParkingInfo {
  hasParking: boolean | null;
  freeParking: boolean | null;
  paidParking: boolean | null;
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
  openingHours: OpeningHoursInfo | null;
  payment: PaymentInfo | null;
  parking: ParkingInfo | null;
  goodForChildren: boolean | null;
  reservable: boolean | null;
  googleMapsUri: string;
  primaryTypeDisplayName: string | null;
}

export interface RankedPlace extends PlaceItem {
  bayesianScore: number;
  sceneScore: number;
  gourmetScore: number;
  gourmetIndex: number;
  isLowSampleRisk: boolean;
  isMajorChain: boolean;
  openingStatus: OpeningStatusResult;
  koharuComment: string;
  distanceMeters: number;
  walkingMinutes: number;
  compassDirection: string;
}

export interface PlacesApiResponse {
  mode: "live" | "mock";
  extendedFieldsEnabled: boolean;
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
  category: GenreCategoryKey;
  keywords: string;
  featured?: boolean;
}

export const GENRE_CATEGORIES: {
  key: Exclude<GenreCategoryKey, "all">;
  label: string;
}[] = [
  { key: "japanese", label: "和食・麺・居酒屋" },
  { key: "western", label: "洋食・欧米・肉" },
  { key: "asian", label: "中華・アジア・カレー" },
  { key: "cafe_sweets", label: "カフェ・パン・スイーツ" },
  { key: "scene", label: "バー・シーン別" },
];

export const GENRE_OPTIONS: GenreOption[] = [
  {
    key: "all",
    label: "すべて",
    emoji: "🍽️",
    category: "all",
    keywords: "すべて 飲食店 全ジャンル",
    featured: true,
  },

  // 和食・麺・居酒屋
  {
    key: "ramen",
    label: "ラーメン",
    emoji: "🍜",
    category: "japanese",
    keywords: "らーめん つけ麺 まぜそば",
    featured: true,
  },
  {
    key: "noodle",
    label: "うどん・そば",
    emoji: "🥢",
    category: "japanese",
    keywords: "うどん そば 蕎麦 麺類",
    featured: true,
  },
  {
    key: "sushi",
    label: "寿司",
    emoji: "🍣",
    category: "japanese",
    keywords: "すし 鮨 回転寿司",
    featured: true,
  },
  {
    key: "izakaya",
    label: "居酒屋",
    emoji: "🏮",
    category: "japanese",
    keywords: "いざかや 酒場 飲み屋",
    featured: true,
  },
  {
    key: "yakitori",
    label: "焼鳥・串",
    emoji: "🍢",
    category: "japanese",
    keywords: "やきとり 焼き鳥 串焼き",
    featured: true,
  },
  {
    key: "yakiniku",
    label: "焼肉",
    emoji: "🥩",
    category: "japanese",
    keywords: "やきにく ホルモン 肉",
    featured: true,
  },
  {
    key: "japanese",
    label: "和食・定食",
    emoji: "🍱",
    category: "japanese",
    keywords: "わしょく 日本料理 定食 割烹 天ぷら",
    featured: true,
  },
  {
    key: "tonkatsu",
    label: "とんかつ",
    emoji: "🍤",
    category: "japanese",
    keywords: "トンカツ 揚げ物 カツ丼",
  },
  {
    key: "seafood",
    label: "海鮮・魚介",
    emoji: "🐟",
    category: "japanese",
    keywords: "かいせん 海鮮丼 牡蠣 オイスター 魚",
  },
  {
    key: "hotpot",
    label: "鍋・しゃぶしゃぶ",
    emoji: "🍲",
    category: "japanese",
    keywords: "なべ もつ鍋 すき焼き しゃぶしゃぶ",
  },

  // 洋食・欧米・肉
  {
    key: "italian",
    label: "イタリアン",
    emoji: "🍝",
    category: "western",
    keywords: "パスタ いたりあん オステリア トラットリア",
    featured: true,
  },
  {
    key: "pizza",
    label: "ピザ",
    emoji: "🍕",
    category: "western",
    keywords: "ぴざ ピッツァ",
  },
  {
    key: "french",
    label: "フレンチ",
    emoji: "🥂",
    category: "western",
    keywords: "ふれんち ビストロ フランス料理",
  },
  {
    key: "western",
    label: "洋食",
    emoji: "🍳",
    category: "western",
    keywords: "ようしょく オムライス ハンバーグ ダイナー",
    featured: true,
  },
  {
    key: "steak",
    label: "ステーキ",
    emoji: "🍖",
    category: "western",
    keywords: "すてーき 鉄板焼き グリル 肉",
  },
  {
    key: "hamburger",
    label: "ハンバーガー",
    emoji: "🍔",
    category: "western",
    keywords: "ばーがー グルメバーガー",
    featured: true,
  },
  {
    key: "spanish",
    label: "スペイン・バル",
    emoji: "🥘",
    category: "western",
    keywords: "すぺいん タパス パエリア 地中海",
  },
  {
    key: "mexican",
    label: "メキシカン",
    emoji: "🌮",
    category: "western",
    keywords: "めきしかん タコス ブリトー",
  },

  // 中華・アジア・カレー
  {
    key: "chinese",
    label: "中華・餃子",
    emoji: "🥟",
    category: "asian",
    keywords: "ちゅうか ぎょうざ 飲茶 点心 台湾 町中華",
    featured: true,
  },
  {
    key: "korean",
    label: "韓国料理",
    emoji: "🌶️",
    category: "asian",
    keywords: "かんこく サムギョプサル チゲ",
    featured: true,
  },
  {
    key: "curry",
    label: "カレー",
    emoji: "🍛",
    category: "asian",
    keywords: "かれー スパイスカレー インド ナン スリランカ",
    featured: true,
  },
  {
    key: "ethnic",
    label: "タイ・アジア",
    emoji: "🌿",
    category: "asian",
    keywords: "えすにっく たい ベトナム フォー インドネシア",
  },

  // カフェ・パン・スイーツ
  {
    key: "cafe",
    label: "カフェ・喫茶",
    emoji: "☕",
    category: "cafe_sweets",
    keywords: "かふぇ コーヒー 珈琲 喫茶店 紅茶",
    featured: true,
  },
  {
    key: "bakery",
    label: "パン・ベーカリー",
    emoji: "🥐",
    category: "cafe_sweets",
    keywords: "ぱん べーかりー ベーグル サンドイッチ",
    featured: true,
  },
  {
    key: "sweets",
    label: "スイーツ",
    emoji: "🍰",
    category: "cafe_sweets",
    keywords: "すいーつ ケーキ デザート アイス ドーナツ チョコ パフェ",
    featured: true,
  },

  // バー・シーン別
  {
    key: "bar",
    label: "バー・ワイン",
    emoji: "🍸",
    category: "scene",
    keywords: "ばー カクテル ワインバー ビアガーデン パブ",
  },
  {
    key: "fine_dining",
    label: "高級・記念日",
    emoji: "✨",
    category: "scene",
    keywords: "ファインダイニング ディナー デート 接待",
  },
  {
    key: "buffet",
    label: "食べ放題",
    emoji: "🍴",
    category: "scene",
    keywords: "ビュッフェ バイキング 食べ放題",
  },
  {
    key: "breakfast",
    label: "モーニング",
    emoji: "🥞",
    category: "scene",
    keywords: "朝食 ブランチ パンケーキ",
  },
  {
    key: "family_fast",
    label: "ファミレス・軽食",
    emoji: "🍟",
    category: "scene",
    keywords: "ファミリーレストラン ファストフード フードコート",
  },
  {
    key: "healthy",
    label: "ヘルシー・サラダ",
    emoji: "🥗",
    category: "scene",
    keywords: "さらだ ヴィーガン ベジタリアン アサイー スープ",
  },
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

export const BUDGET_OPTIONS: { value: BudgetFilter; label: string }[] = [
  { value: "all", label: "予算すべて" },
  { value: "budget", label: "¥ 安め" },
  { value: "moderate", label: "¥¥ ふつう" },
  { value: "upscale", label: "¥¥¥+ 高め" },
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
    coords: { lat: 35.65898, lng: 139.70165 },
  },
  {
    id: "shinjuku",
    label: "新宿駅",
    sublabel: "東京都新宿区",
    coords: { lat: 35.6898, lng: 139.69993 },
  },
  {
    id: "tokyo",
    label: "東京駅",
    sublabel: "東京都千代田区",
    coords: { lat: 35.67949, lng: 139.76598 },
  },
  {
    id: "umeda",
    label: "梅田駅",
    sublabel: "大阪府大阪市",
    coords: { lat: 34.70313, lng: 135.49768 },
  },
  {
    id: "hakata",
    label: "博多駅",
    sublabel: "福岡県福岡市",
    coords: { lat: 33.58975, lng: 130.42055 },
  },
  {
    id: "sapporo",
    label: "札幌駅",
    sublabel: "北海道札幌市",
    coords: { lat: 43.06837, lng: 141.34999 },
  },
];
