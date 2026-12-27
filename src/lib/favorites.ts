import type { StorageLike } from "./search-cache";
import type { Coordinates, PriceLevel, RankedPlace } from "./types";

const FAVORITES_STORAGE_KEY = "gourmet-radar:favorites:v1";
const MAX_FAVORITES = 100;

export interface FavoritePlace {
  id: string;
  name: string;
  address: string;
  location: Coordinates;
  rating: number | null;
  userRatingCount: number;
  priceLevel: PriceLevel | null;
  primaryTypeDisplayName: string | null;
  googleMapsUri: string;
  gourmetIndex: number;
  savedAt: string;
  memo: string;
}

function getDefaultLocalStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadFavorites(
  storage: StorageLike | null = getDefaultLocalStorage()
): FavoritePlace[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as FavoritePlace[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        typeof item.googleMapsUri === "string"
    );
  } catch {
    return [];
  }
}

function persistFavorites(
  items: FavoritePlace[],
  storage: StorageLike | null = getDefaultLocalStorage()
): FavoritePlace[] {
  const trimmed = items.slice(0, MAX_FAVORITES);
  if (storage) {
    try {
      storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // 容量超過・プライベートモード時はメモリ状態のみ維持
    }
  }
  return trimmed;
}

export function toggleFavorite(
  place: RankedPlace,
  storage: StorageLike | null = getDefaultLocalStorage()
): { favorites: FavoritePlace[]; isSaved: boolean } {
  const current = loadFavorites(storage);
  const exists = current.some((item) => item.id === place.id);

  if (exists) {
    const next = persistFavorites(
      current.filter((item) => item.id !== place.id),
      storage
    );
    return { favorites: next, isSaved: false };
  }

  const entry: FavoritePlace = {
    id: place.id,
    name: place.name,
    address: place.address,
    location: place.location,
    rating: place.rating,
    userRatingCount: place.userRatingCount,
    priceLevel: place.priceLevel,
    primaryTypeDisplayName: place.primaryTypeDisplayName,
    googleMapsUri: place.googleMapsUri,
    gourmetIndex: place.gourmetIndex,
    savedAt: new Date().toISOString(),
    memo: "",
  };

  const next = persistFavorites([entry, ...current], storage);
  return { favorites: next, isSaved: true };
}

export function removeFavorite(
  id: string,
  storage: StorageLike | null = getDefaultLocalStorage()
): FavoritePlace[] {
  const current = loadFavorites(storage);
  return persistFavorites(
    current.filter((item) => item.id !== id),
    storage
  );
}

export function updateFavoriteMemo(
  id: string,
  memo: string,
  storage: StorageLike | null = getDefaultLocalStorage()
): FavoritePlace[] {
  const current = loadFavorites(storage);
  const next = current.map((item) =>
    item.id === id ? { ...item, memo: memo.slice(0, 120) } : item
  );
  return persistFavorites(next, storage);
}
