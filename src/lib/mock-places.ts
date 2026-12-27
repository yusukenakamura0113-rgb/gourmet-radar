import { calculateDistanceMeters } from "./ranking";
import type {
  GenreKey,
  ParkingInfo,
  PaymentInfo,
  PlaceItem,
  PriceLevel,
  RankPreference,
} from "./types";

interface MockRestaurantSeed {
  id: string;
  name: string;
  genres: Exclude<GenreKey, "all">[];
  primaryTypeDisplayName: string;
  streetSuffix: string;
  northMeters: number;
  eastMeters: number;
  rating: number;
  userRatingCount: number;
  priceLevel: PriceLevel;
  /** null: 不明, false: 閉店/中休み, number: 現在から閉店までの残り分数, "24h": 24時間 */
  openState: null | false | number | "24h";
  payment: PaymentInfo | null;
  parking: ParkingInfo | null;
  goodForChildren: boolean | null;
  reservable: boolean | null;
}

const MOCK_SEEDS: MockRestaurantSeed[] = [
  {
    id: "mock-ramen-01",
    name: "中華そば 琥珀堂",
    genres: ["ramen", "noodle"],
    primaryTypeDisplayName: "ラーメン店",
    streetSuffix: "1-14-8 グルメビル1F",
    northMeters: 140,
    eastMeters: 95,
    rating: 4.5,
    userRatingCount: 682,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openState: 25, // まもなく中休み（残り25分）
    payment: { cashOnly: true, acceptsCreditCards: false, acceptsNfc: false },
    parking: { hasParking: false, freeParking: false, paidParking: false },
    goodForChildren: false,
    reservable: false,
  },
  {
    id: "mock-sushi-01",
    name: "鮨 凛（りん）",
    genres: ["sushi", "seafood", "fine_dining"],
    primaryTypeDisplayName: "寿司店",
    streetSuffix: "2-8-3 B1F",
    northMeters: -180,
    eastMeters: 210,
    rating: 4.7,
    userRatingCount: 248,
    priceLevel: "PRICE_LEVEL_VERY_EXPENSIVE",
    openState: 180,
    payment: { cashOnly: false, acceptsCreditCards: true, acceptsNfc: true },
    parking: { hasParking: false, freeParking: false, paidParking: false },
    goodForChildren: false,
    reservable: true,
  },
  {
    id: "mock-cafe-01",
    name: "ROASTERY & BAKERY KOTO",
    genres: ["cafe", "bakery", "breakfast", "sweets"],
    primaryTypeDisplayName: "スペシャルティカフェ",
    streetSuffix: "1-5-12 テラス1F",
    northMeters: 90,
    eastMeters: -110,
    rating: 4.4,
    userRatingCount: 514,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openState: 240,
    payment: { cashOnly: false, acceptsCreditCards: true, acceptsNfc: true },
    parking: { hasParking: false, freeParking: false, paidParking: false },
    goodForChildren: true,
    reservable: false,
  },
  {
    id: "mock-yakiniku-01",
    name: "炭火焼肉 黒毛和牛 焔",
    genres: ["yakiniku", "steak", "korean"],
    primaryTypeDisplayName: "焼肉店",
    streetSuffix: "3-2-19 2F",
    northMeters: 310,
    eastMeters: -180,
    rating: 4.6,
    userRatingCount: 390,
    priceLevel: "PRICE_LEVEL_EXPENSIVE",
    openState: 210,
    payment: { cashOnly: false, acceptsCreditCards: true, acceptsNfc: true },
    parking: { hasParking: true, freeParking: true, paidParking: false }, // 駐車場あり＋子連れOK＋予約可
    goodForChildren: true,
    reservable: true,
  },
  {
    id: "mock-western-01",
    name: "Bistro L'Étoile（レトワール）",
    genres: ["french", "western", "bar", "fine_dining"],
    primaryTypeDisplayName: "フレンチビストロ",
    streetSuffix: "2-19-4 アネックス1F",
    northMeters: -240,
    eastMeters: -120,
    rating: 4.9,
    userRatingCount: 6, // ★4.9だが口コミ6件（件数少なめ注意）
    priceLevel: "PRICE_LEVEL_EXPENSIVE",
    openState: 150,
    payment: { cashOnly: false, acceptsCreditCards: true, acceptsNfc: false },
    parking: { hasParking: false, freeParking: false, paidParking: false },
    goodForChildren: false,
    reservable: true,
  },
  {
    id: "mock-izakaya-01",
    name: "大衆酒場 魚と日本酒 まるよし",
    genres: ["izakaya", "seafood", "hotpot"],
    primaryTypeDisplayName: "居酒屋",
    streetSuffix: "1-9-2 駅前横丁",
    northMeters: 160,
    eastMeters: -60,
    rating: 4.3,
    userRatingCount: 924,
    priceLevel: "PRICE_LEVEL_MODERATE",
    openState: 195,
    payment: { cashOnly: true, acceptsCreditCards: false, acceptsNfc: false }, // 現金のみ＋駐車場あり
    parking: { hasParking: true, freeParking: false, paidParking: true },
    goodForChildren: false,
    reservable: true,
  },
  {
    id: "mock-japanese-01",
    name: "割烹・旬菜 季節の食卓 彩",
    genres: ["japanese", "tonkatsu", "healthy"],
    primaryTypeDisplayName: "日本料理店",
    streetSuffix: "2-22-7 和風館1F",
    northMeters: -380,
    eastMeters: 290,
    rating: 4.5,
    userRatingCount: 165,
    priceLevel: "PRICE_LEVEL_EXPENSIVE",
    openState: false, // 中休み・営業時間外
    payment: { cashOnly: false, acceptsCreditCards: true, acceptsNfc: false },
    parking: { hasParking: true, freeParking: true, paidParking: false },
    goodForChildren: true,
    reservable: true,
  },
  {
    id: "mock-noodle-02",
    name: "手打ちうどん 讃岐屋 源",
    genres: ["noodle", "japanese", "tonkatsu"],
    primaryTypeDisplayName: "うどん店",
    streetSuffix: "3-11-5",
    northMeters: 420,
    eastMeters: 310,
    rating: 4.4,
    userRatingCount: 318,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openState: 15, // まもなくL.O.（残り15分）＋現金のみ＋駐車場あり
    payment: { cashOnly: true, acceptsCreditCards: false, acceptsNfc: false },
    parking: { hasParking: true, freeParking: true, paidParking: false },
    goodForChildren: true,
    reservable: false,
  },
  {
    id: "mock-western-02",
    name: "Trattoria Sole（ソーレ）",
    genres: ["italian", "pizza", "western", "spanish"],
    primaryTypeDisplayName: "イタリアン",
    streetSuffix: "1-17-10 3F",
    northMeters: -110,
    eastMeters: 410,
    rating: 4.4,
    userRatingCount: 276,
    priceLevel: "PRICE_LEVEL_MODERATE",
    openState: 160,
    payment: { cashOnly: false, acceptsCreditCards: true, acceptsNfc: true },
    parking: { hasParking: true, freeParking: false, paidParking: true }, // 子連れOK＋駐車場あり＋予約可
    goodForChildren: true,
    reservable: true,
  },
  {
    id: "mock-chain-01",
    name: "一蘭 駅前センター店",
    genres: ["ramen", "noodle"],
    primaryTypeDisplayName: "ラーメン店",
    streetSuffix: "2-4-11 センタービルB1F",
    northMeters: -220,
    eastMeters: -190,
    rating: 4.4,
    userRatingCount: 5412, // 全国チェーン店パターン1
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openState: "24h",
    payment: { cashOnly: false, acceptsCreditCards: true, acceptsNfc: true },
    parking: { hasParking: false, freeParking: false, paidParking: false },
    goodForChildren: false,
    reservable: false,
  },
  {
    id: "mock-japanese-02",
    name: "手打ち蕎麦と天ぷら くらた",
    genres: ["japanese", "noodle"],
    primaryTypeDisplayName: "そば・和食",
    streetSuffix: "3-6-1",
    northMeters: 640,
    eastMeters: -220,
    rating: 4.3,
    userRatingCount: 142,
    priceLevel: "PRICE_LEVEL_MODERATE",
    openState: 120,
    payment: { cashOnly: false, acceptsCreditCards: true, acceptsNfc: false },
    parking: { hasParking: true, freeParking: true, paidParking: false },
    goodForChildren: true,
    reservable: true,
  },
  {
    id: "mock-cafe-02",
    name: "スパイスカレー＆喫茶 琥珀時間",
    genres: ["cafe", "curry", "ethnic", "sweets"],
    primaryTypeDisplayName: "カレー・カフェ",
    streetSuffix: "1-21-3 2F",
    northMeters: -65,
    eastMeters: 175,
    rating: 4.2,
    userRatingCount: 85,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openState: 185,
    payment: { cashOnly: false, acceptsCreditCards: true, acceptsNfc: true },
    parking: { hasParking: false, freeParking: false, paidParking: false },
    goodForChildren: false,
    reservable: false,
  },
  {
    id: "mock-chain-02",
    name: "サイゼリヤ 駅前テラス店",
    genres: ["italian", "western", "family_fast", "buffet"],
    primaryTypeDisplayName: "ファミリー レストラン",
    streetSuffix: "2-15-8 テラス2F",
    northMeters: 520,
    eastMeters: 280,
    rating: 3.9,
    userRatingCount: 1820, // 全国チェーン店パターン2
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openState: 300,
    payment: { cashOnly: false, acceptsCreditCards: true, acceptsNfc: true },
    parking: { hasParking: true, freeParking: true, paidParking: false },
    goodForChildren: true,
    reservable: false,
  },
  {
    id: "mock-sushi-02",
    name: "立ち食い鮨 江戸前 銀鱗",
    genres: ["sushi", "seafood", "yakitori"],
    primaryTypeDisplayName: "立ち食い寿司",
    streetSuffix: "1-3-6 駅北口ガード下",
    northMeters: 195,
    eastMeters: 120,
    rating: 4.3,
    userRatingCount: 96,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openState: 140,
    payment: { cashOnly: true, acceptsCreditCards: false, acceptsNfc: false },
    parking: { hasParking: false, freeParking: false, paidParking: false },
    goodForChildren: false,
    reservable: false,
  },
  {
    id: "mock-ramen-03",
    name: "煮干し中華そば 潮騒",
    genres: ["ramen", "chinese", "hamburger", "mexican"],
    primaryTypeDisplayName: "ラーメン店",
    streetSuffix: "4-1-9",
    northMeters: -710,
    eastMeters: 390,
    rating: 4.6,
    userRatingCount: 42,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openState: null, // 営業時間不明＋設備未取得
    payment: null,
    parking: null,
    goodForChildren: null,
    reservable: null,
  },
];

function resolveAreaPrefix(lat: number, lng: number): string {
  const presets = [
    { lat: 35.65898, lng: 139.70165, prefix: "東京都渋谷区道玄坂" },
    { lat: 35.6898, lng: 139.69993, prefix: "東京都新宿区西新宿" },
    { lat: 35.67949, lng: 139.76598, prefix: "東京都千代田区丸の内" },
    { lat: 34.70313, lng: 135.49768, prefix: "大阪府大阪市北区梅田" },
    { lat: 33.58975, lng: 130.42055, prefix: "福岡県福岡市博多区博多駅前" },
    { lat: 43.06837, lng: 141.34999, prefix: "北海道札幌市北区北6条西" },
  ];

  for (const preset of presets) {
    if (calculateDistanceMeters(lat, lng, preset.lat, preset.lng) < 5000) {
      return preset.prefix;
    }
  }
  return "現在地エリア 中央通り";
}

function buildMockOpeningHours(
  openState: MockRestaurantSeed["openState"],
  now: Date
): {
  openNow: boolean | null;
  openingHours: PlaceItem["openingHours"];
} {
  if (openState === null) {
    return { openNow: null, openingHours: null };
  }
  if (openState === false) {
    return {
      openNow: false,
      openingHours: { openNow: false, nextCloseTime: null, periods: [] },
    };
  }
  if (openState === "24h") {
    return {
      openNow: true,
      openingHours: {
        openNow: true,
        nextCloseTime: null,
        periods: [{ open: { day: 0, hour: 0, minute: 0 } }],
      },
    };
  }
  // openState: number (minutes until close)
  const nextCloseTime = new Date(
    now.getTime() + openState * 60_000
  ).toISOString();
  return {
    openNow: true,
    openingHours: {
      openNow: true,
      nextCloseTime,
      periods: [],
    },
  };
}

export function generateMockPlaces(params: {
  lat: number;
  lng: number;
  radius: number;
  genre: GenreKey;
  rankPreference: RankPreference;
  extendedFieldsEnabled?: boolean;
  now?: Date;
}): PlaceItem[] {
  const {
    lat,
    lng,
    radius,
    genre,
    rankPreference,
    extendedFieldsEnabled = true,
    now = new Date(),
  } = params;
  const areaPrefix = resolveAreaPrefix(lat, lng);
  const metersPerDegLat = 111_320;
  const metersPerDegLng =
    111_320 * Math.max(0.2, Math.cos((lat * Math.PI) / 180));

  const generated = MOCK_SEEDS.filter((seed) =>
    genre === "all" ? true : seed.genres.includes(genre)
  )
    .map((seed) => {
      const placeLat = Number(
        (lat + seed.northMeters / metersPerDegLat).toFixed(6)
      );
      const placeLng = Number(
        (lng + seed.eastMeters / metersPerDegLng).toFixed(6)
      );
      const address = `${areaPrefix}${seed.streetSuffix}`;
      const distance = calculateDistanceMeters(lat, lng, placeLat, placeLng);
      const { openNow, openingHours } = buildMockOpeningHours(
        seed.openState,
        now
      );

      const item: PlaceItem = {
        id: seed.id,
        name: seed.name,
        address,
        location: { lat: placeLat, lng: placeLng },
        rating: seed.rating,
        userRatingCount: seed.userRatingCount,
        priceLevel: seed.priceLevel,
        openNow,
        openingHours,
        payment: extendedFieldsEnabled ? seed.payment : null,
        parking: extendedFieldsEnabled ? seed.parking : null,
        goodForChildren: extendedFieldsEnabled ? seed.goodForChildren : null,
        reservable: extendedFieldsEnabled ? seed.reservable : null,
        googleMapsUri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${seed.name} ${address}`
        )}`,
        primaryTypeDisplayName: seed.primaryTypeDisplayName,
      };

      return { item, distance };
    })
    .filter(({ distance }) => distance <= radius);

  if (rankPreference === "DISTANCE") {
    generated.sort((a, b) => a.distance - b.distance);
  } else {
    generated.sort((a, b) => b.item.userRatingCount - a.item.userRatingCount);
  }

  return generated.map(({ item }) => item);
}
