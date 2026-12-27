import type {
  Coordinates,
  GenreKey,
  PlacesApiResponse,
  RankPreference,
} from "./types";

export const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000; // 5分
const SEARCH_CACHE_PREFIX = "gourmet-radar:search:v2:";
const LAST_STATE_STORAGE_KEY = "gourmet-radar:last-state:v2";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  readonly length: number;
  key(index: number): string | null;
}

export interface SearchCacheKeyParams {
  lat: number;
  lng: number;
  radius: number;
  genre: GenreKey;
  rankPreference: RankPreference;
}

export interface CachedSearchEntry {
  data: PlacesApiResponse;
  cachedAt: number;
  expiresAt: number;
}

export interface SavedSearchState {
  coords: Coordinates;
  areaLabel: string;
  isUsingGps: boolean;
  radius: number;
  genre: GenreKey;
  rankPreference: RankPreference;
}

/**
 * 緯度・経度を小数点第3位（約100mグリッド）に丸めて正規化する。
 */
export function roundCoordinateForCache(value: number): string {
  const rounded = Math.round(value * 1000) / 1000;
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  return normalized.toFixed(3);
}

/**
 * 同一検索条件に対する sessionStorage キャッシュキーを生成する。
 */
export function buildSearchCacheKey(params: SearchCacheKeyParams): string {
  const latKey = roundCoordinateForCache(params.lat);
  const lngKey = roundCoordinateForCache(params.lng);
  return `${SEARCH_CACHE_PREFIX}${latKey}:${lngKey}:${params.radius}:${params.genre}:${params.rankPreference}`;
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * 期限切れの検索キャッシュを削除する。
 */
export function pruneExpiredSearchCache(
  storage: StorageLike | null = getDefaultStorage(),
  now = Date.now()
): void {
  if (!storage) return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key || !key.startsWith(SEARCH_CACHE_PREFIX)) continue;
      const raw = storage.getItem(key);
      if (!raw) {
        keysToRemove.push(key);
        continue;
      }
      try {
        const parsed = JSON.parse(raw) as Partial<CachedSearchEntry>;
        if (typeof parsed.expiresAt !== "number" || parsed.expiresAt <= now) {
          keysToRemove.push(key);
        }
      } catch {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      storage.removeItem(key);
    }
  } catch {
    // ストレージアクセス不可時は無視
  }
}

/**
 * 5分以内の有効な検索キャッシュがあれば返す。
 */
export function getCachedSearchResult(
  params: SearchCacheKeyParams,
  storage: StorageLike | null = getDefaultStorage(),
  now = Date.now()
): CachedSearchEntry | null {
  if (!storage) return null;
  const key = buildSearchCacheKey(params);
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<CachedSearchEntry>;
    if (
      !parsed ||
      !parsed.data ||
      typeof parsed.cachedAt !== "number" ||
      typeof parsed.expiresAt !== "number"
    ) {
      storage.removeItem(key);
      return null;
    }

    if (parsed.expiresAt <= now) {
      storage.removeItem(key);
      return null;
    }

    return {
      data: parsed.data,
      cachedAt: parsed.cachedAt,
      expiresAt: parsed.expiresAt,
    };
  } catch {
    return null;
  }
}

/**
 * 検索結果を sessionStorage に 5 分間保存する。
 */
export function setCachedSearchResult(
  params: SearchCacheKeyParams,
  data: PlacesApiResponse,
  storage: StorageLike | null = getDefaultStorage(),
  now = Date.now()
): CachedSearchEntry {
  const entry: CachedSearchEntry = {
    data,
    cachedAt: now,
    expiresAt: now + SEARCH_CACHE_TTL_MS,
  };

  if (!storage) return entry;

  const key = buildSearchCacheKey(params);
  try {
    pruneExpiredSearchCache(storage, now);
    storage.setItem(key, JSON.stringify(entry));
  } catch {
    // 容量超過・プライベートモード時はフォールバック
  }

  return entry;
}

/**
 * リロード時の重複API呼出を防ぐため直前の検索条件を sessionStorage に保持する。
 */
export function saveLastSearchState(
  state: SavedSearchState,
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(LAST_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 無視
  }
}

export function loadLastSearchState(
  storage: StorageLike | null = getDefaultStorage()
): SavedSearchState | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(LAST_STATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedSearchState>;
    if (
      !parsed ||
      !parsed.coords ||
      typeof parsed.coords.lat !== "number" ||
      typeof parsed.coords.lng !== "number" ||
      typeof parsed.areaLabel !== "string" ||
      typeof parsed.radius !== "number" ||
      typeof parsed.genre !== "string" ||
      (parsed.rankPreference !== "POPULARITY" &&
        parsed.rankPreference !== "DISTANCE")
    ) {
      return null;
    }
    return {
      coords: parsed.coords,
      areaLabel: parsed.areaLabel,
      isUsingGps: Boolean(parsed.isUsingGps),
      radius: parsed.radius,
      genre: parsed.genre as GenreKey,
      rankPreference: parsed.rankPreference,
    };
  } catch {
    return null;
  }
}
