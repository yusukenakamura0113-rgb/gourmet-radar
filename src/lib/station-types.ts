import type { Coordinates, PresetArea } from "./types";

export interface StationRecord {
  id: string;
  name: string;
  label: string;
  prefCode: number;
  prefecture: string;
  lines: string;
  lineCount: number;
  coords: Coordinates;
}

export interface StationSearchResult {
  totalStations: number;
  matchedCount: number;
  stations: StationRecord[];
}

export interface PrefectureOption {
  code: number;
  name: string;
}

export const PREFECTURES: PrefectureOption[] = [
  { code: 1, name: "北海道" },
  { code: 2, name: "青森県" },
  { code: 3, name: "岩手県" },
  { code: 4, name: "宮城県" },
  { code: 5, name: "秋田県" },
  { code: 6, name: "山形県" },
  { code: 7, name: "福島県" },
  { code: 8, name: "茨城県" },
  { code: 9, name: "栃木県" },
  { code: 10, name: "群馬県" },
  { code: 11, name: "埼玉県" },
  { code: 12, name: "千葉県" },
  { code: 13, name: "東京都" },
  { code: 14, name: "神奈川県" },
  { code: 15, name: "新潟県" },
  { code: 16, name: "富山県" },
  { code: 17, name: "石川県" },
  { code: 18, name: "福井県" },
  { code: 19, name: "山梨県" },
  { code: 20, name: "長野県" },
  { code: 21, name: "岐阜県" },
  { code: 22, name: "静岡県" },
  { code: 23, name: "愛知県" },
  { code: 24, name: "三重県" },
  { code: 25, name: "滋賀県" },
  { code: 26, name: "京都府" },
  { code: 27, name: "大阪府" },
  { code: 28, name: "兵庫県" },
  { code: 29, name: "奈良県" },
  { code: 30, name: "和歌山県" },
  { code: 31, name: "鳥取県" },
  { code: 32, name: "島根県" },
  { code: 33, name: "岡山県" },
  { code: 34, name: "広島県" },
  { code: 35, name: "山口県" },
  { code: 36, name: "徳島県" },
  { code: 37, name: "香川県" },
  { code: 38, name: "愛媛県" },
  { code: 39, name: "高知県" },
  { code: 40, name: "福岡県" },
  { code: 41, name: "佐賀県" },
  { code: 42, name: "長崎県" },
  { code: 43, name: "熊本県" },
  { code: 44, name: "大分県" },
  { code: 45, name: "宮崎県" },
  { code: 46, name: "鹿児島県" },
  { code: 47, name: "沖縄県" },
];

export const POPULAR_STATIONS: PresetArea[] = [
  {
    id: "shibuya",
    label: "渋谷駅",
    sublabel: "東京都・山手線 他",
    coords: { lat: 35.65898, lng: 139.70165 },
  },
  {
    id: "shinjuku",
    label: "新宿駅",
    sublabel: "東京都・山手線・中央線 他",
    coords: { lat: 35.6898, lng: 139.69993 },
  },
  {
    id: "tokyo",
    label: "東京駅",
    sublabel: "東京都・新幹線・山手線 他",
    coords: { lat: 35.67949, lng: 139.76598 },
  },
  {
    id: "ikebukuro",
    label: "池袋駅",
    sublabel: "東京都・山手線・丸ノ内線 他",
    coords: { lat: 35.73064, lng: 139.7094 },
  },
  {
    id: "yokohama",
    label: "横浜駅",
    sublabel: "神奈川県・東海道線 他",
    coords: { lat: 35.46585, lng: 139.62208 },
  },
  {
    id: "omiya",
    label: "大宮駅",
    sublabel: "埼玉県・高崎線・宇都宮線 他",
    coords: { lat: 35.90653, lng: 139.62356 },
  },
  {
    id: "nagoya",
    label: "名古屋駅",
    sublabel: "愛知県・東海道新幹線 他",
    coords: { lat: 35.17092, lng: 136.88195 },
  },
  {
    id: "umeda",
    label: "梅田駅",
    sublabel: "大阪府・御堂筋線",
    coords: { lat: 34.70313, lng: 135.49768 },
  },
  {
    id: "namba",
    label: "難波駅",
    sublabel: "大阪府・御堂筋線・南海本線 他",
    coords: { lat: 34.66488, lng: 135.50059 },
  },
  {
    id: "kyoto",
    label: "京都駅",
    sublabel: "京都府・烏丸線・東海道線 他",
    coords: { lat: 34.98538, lng: 135.75884 },
  },
  {
    id: "hakata",
    label: "博多駅",
    sublabel: "福岡県・鹿児島線・新幹線 他",
    coords: { lat: 33.58975, lng: 130.42055 },
  },
  {
    id: "sapporo",
    label: "札幌駅",
    sublabel: "北海道・函館線",
    coords: { lat: 43.06837, lng: 141.34999 },
  },
];

const RECENT_STATIONS_KEY = "gourmet-radar:recent-stations:v1";
const MAX_RECENT_STATIONS = 6;

export function loadRecentStations(): PresetArea[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_STATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PresetArea[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === "string" &&
        typeof item.label === "string" &&
        item.coords &&
        typeof item.coords.lat === "number" &&
        typeof item.coords.lng === "number"
    );
  } catch {
    return [];
  }
}

export function saveRecentStation(area: PresetArea): PresetArea[] {
  const current = loadRecentStations();
  const next = [
    area,
    ...current.filter((item) => item.label !== area.label),
  ].slice(0, MAX_RECENT_STATIONS);

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(RECENT_STATIONS_KEY, JSON.stringify(next));
    } catch {
      // localStorage 利用不可時は無視
    }
  }
  return next;
}
