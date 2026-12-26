import rawStations from "@/data/japan-stations.json";
import {
  PREFECTURES,
  type StationRecord,
  type StationSearchResult,
} from "./station-types";

export { PREFECTURES };
export type { StationRecord, StationSearchResult };

/**
 * [name, prefCode, lineSummary, lineCount, lat, lng]
 */
type CompactStationTuple = [string, number, string, number, number, number];

const PREF_NAME_MAP = new Map<number, string>(
  PREFECTURES.map((p) => [p.code, p.name])
);

const STATIONS_DATA: CompactStationTuple[] =
  rawStations as CompactStationTuple[];

export const TOTAL_STATION_COUNT = STATIONS_DATA.length;

function toHiragana(input: string): string {
  return input.replace(/[\u30a1-\u30f6]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

/**
 * 検索クエリを正規化する（空白除去・末尾「駅」除去・カタカナ→ひらがな統一・小文字化）。
 */
export function normalizeStationQuery(query: string): string {
  const trimmed = query.trim().replace(/\s+/g, "");
  const withoutEki =
    trimmed.length > 1 && trimmed.endsWith("駅")
      ? trimmed.slice(0, -1)
      : trimmed;
  return toHiragana(withoutEki.toLowerCase());
}

function toStationRecord(
  tuple: CompactStationTuple,
  index: number
): StationRecord {
  const [name, prefCode, lines, lineCount, lat, lng] = tuple;
  const prefecture = PREF_NAME_MAP.get(prefCode) ?? "";
  const label = name.endsWith("駅") ? name : `${name}駅`;
  return {
    id: `st-${prefCode}-${index}`,
    name,
    label,
    prefCode,
    prefecture,
    lines,
    lineCount,
    coords: { lat, lng },
  };
}

export interface StationSearchOptions {
  query?: string;
  prefCode?: number | null;
  limit?: number;
}

/**
 * 全国約9,000駅（国土数値情報 N02-24 ベース）から駅名・路線名・都道府県で検索する。
 */
export function searchStations(
  options: StationSearchOptions = {}
): StationSearchResult {
  const normalizedQuery = normalizeStationQuery(options.query ?? "");
  const prefCode =
    typeof options.prefCode === "number" &&
    options.prefCode >= 1 &&
    options.prefCode <= 47
      ? options.prefCode
      : null;
  const limit = Math.max(1, Math.min(options.limit ?? 40, 100));

  const scored: {
    tier: number;
    lineCount: number;
    index: number;
    tuple: CompactStationTuple;
  }[] = [];

  for (let i = 0; i < STATIONS_DATA.length; i++) {
    const tuple = STATIONS_DATA[i];
    const [name, stPref, lines, lineCount] = tuple;

    if (prefCode !== null && stPref !== prefCode) {
      continue;
    }

    if (!normalizedQuery) {
      scored.push({ tier: 0, lineCount, index: i, tuple });
      continue;
    }

    const normName = toHiragana(name.toLowerCase());
    const normLines = toHiragana(lines.toLowerCase());

    if (normName === normalizedQuery) {
      scored.push({ tier: 0, lineCount, index: i, tuple });
    } else if (normName.startsWith(normalizedQuery)) {
      scored.push({ tier: 1, lineCount, index: i, tuple });
    } else if (normName.includes(normalizedQuery)) {
      scored.push({ tier: 2, lineCount, index: i, tuple });
    } else if (normLines.includes(normalizedQuery)) {
      scored.push({ tier: 3, lineCount, index: i, tuple });
    }
  }

  scored.sort((a, b) => {
    if (a.tier !== b.tier) return a.tier - b.tier;
    if (b.lineCount !== a.lineCount) return b.lineCount - a.lineCount;
    return a.index - b.index;
  });

  const stations = scored
    .slice(0, limit)
    .map((entry) => toStationRecord(entry.tuple, entry.index));

  return {
    totalStations: TOTAL_STATION_COUNT,
    matchedCount: scored.length,
    stations,
  };
}
