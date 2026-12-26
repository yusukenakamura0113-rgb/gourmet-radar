import { calculateDistanceMeters } from "./ranking";
import type { GenreKey, PlaceItem, PriceLevel, RankPreference } from "./types";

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
  openNow: boolean | null;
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
    openNow: true,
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
    openNow: true,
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
    openNow: true,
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
    openNow: true,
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
    userRatingCount: 6,
    priceLevel: "PRICE_LEVEL_EXPENSIVE",
    openNow: true,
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
    openNow: true,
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
    openNow: false,
  },
  {
    id: "mock-ramen-02",
    name: "濃厚鶏白湯 麺処 はやぶさ",
    genres: ["ramen", "chinese"],
    primaryTypeDisplayName: "ラーメン店",
    streetSuffix: "3-11-5",
    northMeters: 420,
    eastMeters: 310,
    rating: 4.2,
    userRatingCount: 318,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openNow: true,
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
    openNow: true,
  },
  {
    id: "mock-izakaya-02",
    name: "備長炭やきとり 鳥政",
    genres: ["izakaya", "yakitori"],
    primaryTypeDisplayName: "焼鳥・居酒屋",
    streetSuffix: "2-4-11 路地裏1F",
    northMeters: -520,
    eastMeters: -280,
    rating: 4.4,
    userRatingCount: 84,
    priceLevel: "PRICE_LEVEL_MODERATE",
    openNow: false,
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
    openNow: true,
  },
  {
    id: "mock-cafe-02",
    name: "スパイスカレー＆喫茶 琥珀時間",
    genres: ["cafe", "curry", "ethnic", "sweets"],
    primaryTypeDisplayName: "カレー・カフェ",
    streetSuffix: "1-21-3 2F",
    northMeters: -65,
    eastMeters: 175,
    rating: 4.1,
    userRatingCount: 53,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openNow: true,
  },
  {
    id: "mock-yakiniku-02",
    name: "クラフトバーガー＆グリル まるたけ",
    genres: ["hamburger", "steak", "mexican", "family_fast", "buffet"],
    primaryTypeDisplayName: "ハンバーガー・グリル",
    streetSuffix: "2-15-8",
    northMeters: 730,
    eastMeters: 380,
    rating: 4.0,
    userRatingCount: 215,
    priceLevel: "PRICE_LEVEL_MODERATE",
    openNow: true,
  },
  {
    id: "mock-sushi-02",
    name: "立ち食い鮨 江戸前 銀鱗",
    genres: ["sushi", "seafood"],
    primaryTypeDisplayName: "立ち食い寿司",
    streetSuffix: "1-3-6 駅北口ガード下",
    northMeters: 210,
    eastMeters: 150,
    rating: 4.2,
    userRatingCount: 47,
    priceLevel: "PRICE_LEVEL_MODERATE",
    openNow: true,
  },
  {
    id: "mock-ramen-03",
    name: "煮干し中華そば 潮騒",
    genres: ["ramen", "chinese"],
    primaryTypeDisplayName: "ラーメン店",
    streetSuffix: "4-1-9",
    northMeters: -780,
    eastMeters: 430,
    rating: 4.6,
    userRatingCount: 19,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openNow: null,
  },
];

function resolveAreaPrefix(lat: number, lng: number): string {
  const presets = [
    { lat: 35.658034, lng: 139.701636, prefix: "東京都渋谷区道玄坂" },
    { lat: 35.689592, lng: 139.700413, prefix: "東京都新宿区西新宿" },
    { lat: 35.681236, lng: 139.767125, prefix: "東京都千代田区丸の内" },
    { lat: 34.702485, lng: 135.495951, prefix: "大阪府大阪市北区梅田" },
    { lat: 33.590184, lng: 130.420685, prefix: "福岡県福岡市博多区博多駅前" },
    { lat: 43.068661, lng: 141.350755, prefix: "北海道札幌市北区北6条西" },
  ];

  for (const preset of presets) {
    if (calculateDistanceMeters(lat, lng, preset.lat, preset.lng) < 5000) {
      return preset.prefix;
    }
  }
  return "現在地エリア 中央通り";
}

export function generateMockPlaces(params: {
  lat: number;
  lng: number;
  radius: number;
  genre: GenreKey;
  rankPreference: RankPreference;
}): PlaceItem[] {
  const { lat, lng, radius, genre, rankPreference } = params;
  const areaPrefix = resolveAreaPrefix(lat, lng);
  const metersPerDegLat = 111_320;
  const metersPerDegLng =
    111_320 * Math.max(0.2, Math.cos((lat * Math.PI) / 180));

  const generated = MOCK_SEEDS.filter((seed) =>
    genre === "all" ? true : seed.genres.includes(genre)
  )
    .map((seed) => {
      const placeLat = Number((lat + seed.northMeters / metersPerDegLat).toFixed(6));
      const placeLng = Number((lng + seed.eastMeters / metersPerDegLng).toFixed(6));
      const address = `${areaPrefix}${seed.streetSuffix}`;
      const distance = calculateDistanceMeters(lat, lng, placeLat, placeLng);

      const item: PlaceItem = {
        id: seed.id,
        name: seed.name,
        address,
        location: { lat: placeLat, lng: placeLng },
        rating: seed.rating,
        userRatingCount: seed.userRatingCount,
        priceLevel: seed.priceLevel,
        openNow: seed.openNow,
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
