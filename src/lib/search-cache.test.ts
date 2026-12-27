import { describe, expect, it } from "vitest";
import {
  buildSearchCacheKey,
  getCachedSearchResult,
  loadLastSearchState,
  roundCoordinateForCache,
  saveLastSearchState,
  SEARCH_CACHE_TTL_MS,
  setCachedSearchResult,
  type StorageLike,
} from "./search-cache";
import type { PlacesApiResponse } from "./types";

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
    get length() {
      return store.size;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
  };
}

const SAMPLE_RESPONSE: PlacesApiResponse = {
  mode: "mock",
  extendedFieldsEnabled: true,
  places: [],
  fetchedAt: "2026-12-24T00:00:00.000Z",
  query: {
    lat: 35.658034,
    lng: 139.701636,
    radius: 1000,
    genre: "ramen",
    rankPreference: "POPULARITY",
  },
};

describe("search-cache", () => {
  it("rounds coordinates to 3 decimal places (~100m grid)", () => {
    expect(roundCoordinateForCache(35.658034)).toBe("35.658");
    expect(roundCoordinateForCache(35.65849)).toBe("35.658");
    expect(roundCoordinateForCache(35.65851)).toBe("35.659");
    expect(roundCoordinateForCache(-0.0001)).toBe("0.000");
  });

  it("produces the same cache key for slight GPS jitter within ~100m", () => {
    const keyA = buildSearchCacheKey({
      lat: 35.65812,
      lng: 139.70181,
      radius: 1000,
      genre: "ramen",
      rankPreference: "POPULARITY",
    });
    const keyB = buildSearchCacheKey({
      lat: 35.65841,
      lng: 139.70212,
      radius: 1000,
      genre: "ramen",
      rankPreference: "POPULARITY",
    });
    expect(keyA).toBe(keyB);
  });

  it("distinguishes cache keys by radius, genre, and rankPreference", () => {
    const base = {
      lat: 35.658,
      lng: 139.702,
      radius: 1000,
      genre: "ramen" as const,
      rankPreference: "POPULARITY" as const,
    };
    expect(buildSearchCacheKey(base)).not.toBe(
      buildSearchCacheKey({ ...base, radius: 2000 })
    );
    expect(buildSearchCacheKey(base)).not.toBe(
      buildSearchCacheKey({ ...base, genre: "cafe" })
    );
    expect(buildSearchCacheKey(base)).not.toBe(
      buildSearchCacheKey({ ...base, rankPreference: "DISTANCE" })
    );
  });

  it("returns cached response within 5 minutes and expires after 5 minutes", () => {
    const storage = createMemoryStorage();
    const params = {
      lat: 35.658034,
      lng: 139.701636,
      radius: 1000,
      genre: "ramen" as const,
      rankPreference: "POPULARITY" as const,
    };
    const t0 = 1_700_000_000_000;

    setCachedSearchResult(params, SAMPLE_RESPONSE, storage, t0);

    // 4分59秒後はキャッシュヒット（座標に微小なGPS揺れがあってもヒット）
    const hit = getCachedSearchResult(
      { ...params, lat: 35.65821, lng: 139.70198 },
      storage,
      t0 + SEARCH_CACHE_TTL_MS - 1000
    );
    expect(hit).not.toBeNull();
    expect(hit?.data.mode).toBe("mock");

    // 5分経過後は期限切れとして破棄
    const expired = getCachedSearchResult(
      params,
      storage,
      t0 + SEARCH_CACHE_TTL_MS
    );
    expect(expired).toBeNull();
  });

  it("saves and restores last search state cleanly", () => {
    const storage = createMemoryStorage();
    const state = {
      coords: { lat: 35.689592, lng: 139.700413 },
      areaLabel: "新宿駅",
      isUsingGps: false,
      radius: 2000,
      genre: "sushi" as const,
      rankPreference: "DISTANCE" as const,
    };

    saveLastSearchState(state, storage);
    expect(loadLastSearchState(storage)).toEqual(state);
  });
});
