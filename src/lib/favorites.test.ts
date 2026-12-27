import { describe, expect, it } from "vitest";
import {
  loadFavorites,
  removeFavorite,
  toggleFavorite,
  updateFavoriteMemo,
} from "./favorites";
import type { StorageLike } from "./search-cache";
import type { RankedPlace } from "./types";

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
    removeItem: (k) => {
      store.delete(k);
    },
    get length() {
      return store.size;
    },
    key: (i) => Array.from(store.keys())[i] ?? null,
  };
}

const SAMPLE_RANKED: RankedPlace = {
  id: "fav-1",
  name: "中華そば 琥珀堂",
  address: "東京都渋谷区道玄坂1-14-8",
  location: { lat: 35.659, lng: 139.702 },
  rating: 4.5,
  userRatingCount: 682,
  priceLevel: "PRICE_LEVEL_INEXPENSIVE",
  openNow: true,
  openingHours: null,
  payment: null,
  parking: null,
  goodForChildren: null,
  reservable: null,
  googleMapsUri: "https://maps.google.com/?cid=1",
  primaryTypeDisplayName: "ラーメン店",
  bayesianScore: 4.48,
  sceneScore: 4.48,
  gourmetScore: 4.48,
  gourmetIndex: 3.58,
  isLowSampleRisk: false,
  isMajorChain: false,
  openingStatus: { status: "OPEN", minutesUntilClose: 60, nextCloseTimeJst: "15:00" },
  koharuComment: "鉄板店やで！",
  distanceMeters: 180,
  walkingMinutes: 3,
  compassDirection: "北東",
};

describe("favorites localStorage store", () => {
  it("toggles saving and removing a place cleanly", () => {
    const storage = createMemoryStorage();
    const added = toggleFavorite(SAMPLE_RANKED, storage);
    expect(added.isSaved).toBe(true);
    expect(added.favorites).toHaveLength(1);
    expect(loadFavorites(storage)[0].name).toBe("中華そば 琥珀堂");

    const removed = toggleFavorite(SAMPLE_RANKED, storage);
    expect(removed.isSaved).toBe(false);
    expect(removed.favorites).toHaveLength(0);
  });

  it("updates memo and removes by id", () => {
    const storage = createMemoryStorage();
    toggleFavorite(SAMPLE_RANKED, storage);
    const updated = updateFavoriteMemo("fav-1", "塩ラーメン絶品", storage);
    expect(updated[0].memo).toBe("塩ラーメン絶品");

    const afterRemove = removeFavorite("fav-1", storage);
    expect(afterRemove).toHaveLength(0);
  });
});
