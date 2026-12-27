"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Dices,
  Info,
  List,
  Map as MapIcon,
  MapPinOff,
  RotateCcw,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { FavoritesModal } from "@/components/FavoritesModal";
import { FilterSortBar } from "@/components/FilterSortBar";
import { GenrePickerModal } from "@/components/GenrePickerModal";
import { Header } from "@/components/Header";
import { KoharuPickModal } from "@/components/KoharuPickModal";
import { PlaceCard } from "@/components/PlaceCard";
import { SceneSelector } from "@/components/SceneSelector";
import { SearchControls } from "@/components/SearchControls";
import { StationPickerModal } from "@/components/StationPickerModal";
import {
  loadFavorites,
  removeFavorite,
  toggleFavorite,
  updateFavoriteMemo,
  type FavoritePlace,
} from "@/lib/favorites";
import {
  buildShareText,
  filterAndSortPlaces,
  pickKoharuRecommendation,
  SCENE_CONFIGS,
} from "@/lib/ranking";
import {
  getCachedSearchResult,
  loadLastSearchState,
  saveLastSearchState,
  setCachedSearchResult,
} from "@/lib/search-cache";
import {
  PRESET_AREAS,
  type BudgetFilter,
  type Coordinates,
  type GenreKey,
  type MinReviewCount,
  type PlaceItem,
  type PlacesApiResponse,
  type PresetArea,
  type RankedPlace,
  type RankPreference,
  type SceneMode,
  type SortOption,
} from "@/lib/types";

const DynamicMapView = dynamic(
  () => import("@/components/MapView").then((mod) => mod.MapView),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[340px] items-center justify-center rounded-2xl border border-stone-200 bg-white text-xs font-bold text-stone-500">
        地図を読み込み中...
      </div>
    ),
  }
);

const DEFAULT_AREA = PRESET_AREAS[0]; // 渋谷駅
const SEARCH_DEBOUNCE_MS = 250;
const REFRESH_COOLDOWN_MS = 1200;

interface LocationGuidance {
  title: string;
  description: string;
  hint: string;
}

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-2xl border border-stone-200/80 bg-white p-3.5">
      <div className="mb-2.5 flex items-center justify-between">
        <div className="flex gap-1.5">
          <div className="h-5 w-10 rounded-lg bg-stone-200" />
          <div className="h-5 w-20 rounded-md bg-stone-100" />
          <div className="h-5 w-16 rounded-md bg-stone-100" />
        </div>
        <div className="h-5 w-14 rounded-full bg-stone-100" />
      </div>
      <div className="h-5 w-3/4 rounded bg-stone-200" />
      <div className="mt-2.5 h-14 w-full rounded-xl bg-stone-100" />
      <div className="mt-2 h-10 w-full rounded-xl bg-brand-50/70" />
      <div className="mt-3 grid grid-cols-2 gap-1.5">
        <div className="h-10 rounded-xl bg-stone-200" />
        <div className="h-10 rounded-xl bg-stone-100" />
        <div className="h-10 rounded-xl bg-stone-100" />
        <div className="h-10 rounded-xl bg-stone-100" />
      </div>
    </div>
  );
}

export function GourmetRadarApp() {
  const [coords, setCoords] = useState<Coordinates>(DEFAULT_AREA.coords);
  const [areaLabel, setAreaLabel] = useState<string>(DEFAULT_AREA.label);
  const [isUsingGps, setIsUsingGps] = useState<boolean>(false);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [locationGuidance, setLocationGuidance] =
    useState<LocationGuidance | null>(null);

  // シーンモード（v2 Koharu Edition）
  const [scene, setScene] = useState<SceneMode>("standard");

  // サーバー検索パラメータ
  const [radius, setRadius] = useState<number>(
    SCENE_CONFIGS.standard.defaultRadius
  );
  const [genre, setGenre] = useState<GenreKey>("all");
  const [rankPreference, setRankPreference] =
    useState<RankPreference>("POPULARITY");
  const [isStateHydrated, setIsStateHydrated] = useState<boolean>(false);

  // クライアント側フィルタ＆並び替え（API再通信なし）
  const [sortBy, setSortBy] = useState<SortOption>(
    SCENE_CONFIGS.standard.defaultSortBy
  );
  const [openNowOnly, setOpenNowOnly] = useState<boolean>(
    SCENE_CONFIGS.standard.defaultOpenNowOnly
  );
  const [parkingOnly, setParkingOnly] = useState<boolean>(
    SCENE_CONFIGS.standard.defaultParkingOnly
  );
  const [goodForChildrenOnly, setGoodForChildrenOnly] = useState<boolean>(
    SCENE_CONFIGS.standard.defaultGoodForChildrenOnly
  );
  const [excludeChains, setExcludeChains] = useState<boolean>(
    SCENE_CONFIGS.standard.defaultExcludeChains
  );
  const [budgetFilter, setBudgetFilter] = useState<BudgetFilter>("all");
  const [minReviewCount, setMinReviewCount] = useState<MinReviewCount>(
    SCENE_CONFIGS.standard.defaultMinReviewCount
  );

  // 表示モード（リスト / 無料OpenStreetMap地図）
  const [viewMode, setViewMode] = useState<"list" | "map">("list");

  // お気に入り（行きたい♡）・こはるピックアップ・共有トースト
  const [favorites, setFavorites] = useState<FavoritePlace[]>([]);
  const [favoritesOpen, setFavoritesOpen] = useState<boolean>(false);
  const [pickedPlaceId, setPickedPlaceId] = useState<string | null>(null);
  const [pickedHistory, setPickedHistory] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // 取得結果・キャッシュ・連続タップ防止状態
  const [rawPlaces, setRawPlaces] = useState<PlaceItem[]>([]);
  const [mode, setMode] = useState<"live" | "mock" | null>(null);
  const [extendedFieldsEnabled, setExtendedFieldsEnabled] =
    useState<boolean>(true);
  const [servedFromCache, setServedFromCache] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshCooldown, setIsRefreshCooldown] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // モーダル・案内UI開閉
  const [mockBannerDismissed, setMockBannerDismissed] =
    useState<boolean>(false);
  const [mockGuideExpanded, setMockGuideExpanded] = useState<boolean>(false);
  const [stationPickerOpen, setStationPickerOpen] = useState<boolean>(false);
  const [genrePickerOpen, setGenrePickerOpen] = useState<boolean>(false);

  const abortRef = useRef<AbortController | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(message);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  }, []);

  // 初回マウント時に検索状態とお気に入りを復元
  useEffect(() => {
    const saved = loadLastSearchState();
    if (saved) {
      setCoords(saved.coords);
      setAreaLabel(saved.areaLabel);
      setIsUsingGps(saved.isUsingGps);
      setRadius(saved.radius);
      setGenre(saved.genre);
      setRankPreference(saved.rankPreference);
    }
    setFavorites(loadFavorites());
    setIsStateHydrated(true);
  }, []);

  // 検索条件を sessionStorage に保存
  useEffect(() => {
    if (!isStateHydrated) return;
    saveLastSearchState({
      coords,
      areaLabel,
      isUsingGps,
      radius,
      genre,
      rankPreference,
    });
  }, [
    isStateHydrated,
    coords,
    areaLabel,
    isUsingGps,
    radius,
    genre,
    rankPreference,
  ]);

  const startRefreshCooldown = useCallback(() => {
    if (cooldownTimerRef.current) {
      clearTimeout(cooldownTimerRef.current);
    }
    setIsRefreshCooldown(true);
    cooldownTimerRef.current = setTimeout(() => {
      setIsRefreshCooldown(false);
    }, REFRESH_COOLDOWN_MS);
  }, []);

  const fetchPlaces = useCallback(
    async (
      targetCoords: Coordinates,
      targetRadius: number,
      targetGenre: GenreKey,
      targetRankPreference: RankPreference,
      options?: { forceRefresh?: boolean }
    ) => {
      const forceRefresh = options?.forceRefresh ?? false;
      const cacheKeyParams = {
        lat: targetCoords.lat,
        lng: targetCoords.lng,
        radius: targetRadius,
        genre: targetGenre,
        rankPreference: targetRankPreference,
      };

      if (!forceRefresh) {
        const cached = getCachedSearchResult(cacheKeyParams);
        if (cached) {
          abortRef.current?.abort();
          setRawPlaces(cached.data.places);
          setMode(cached.data.mode);
          setExtendedFieldsEnabled(cached.data.extendedFieldsEnabled ?? true);
          setServedFromCache(true);
          setErrorMessage(null);
          setIsLoading(false);
          return;
        }
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoading(true);
      setServedFromCache(false);
      setErrorMessage(null);

      try {
        const params = new URLSearchParams({
          lat: String(targetCoords.lat),
          lng: String(targetCoords.lng),
          radius: String(targetRadius),
          genre: targetGenre,
          rankPreference: targetRankPreference,
        });

        const res = await fetch(`/api/places?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!res.ok) {
          const payload = (await res.json().catch(() => null)) as {
            error?: string;
          } | null;
          throw new Error(
            payload?.error || `検索に失敗しました (HTTP ${res.status})`
          );
        }

        const data = (await res.json()) as PlacesApiResponse;
        setCachedSearchResult(cacheKeyParams, data);
        setRawPlaces(data.places);
        setMode(data.mode);
        setExtendedFieldsEnabled(data.extendedFieldsEnabled ?? true);
        setServedFromCache(false);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "通信エラーが発生しました。もう一度お試しください。"
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!isStateHydrated) return;

    const cacheHit = getCachedSearchResult({
      lat: coords.lat,
      lng: coords.lng,
      radius,
      genre,
      rankPreference,
    });

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (cacheHit) {
      fetchPlaces(coords, radius, genre, rankPreference, {
        forceRefresh: false,
      });
      return;
    }

    setIsLoading(true);
    debounceTimerRef.current = setTimeout(() => {
      fetchPlaces(coords, radius, genre, rankPreference, {
        forceRefresh: false,
      });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [
    isStateHydrated,
    coords,
    radius,
    genre,
    rankPreference,
    fetchPlaces,
  ]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleSelectScene = useCallback((nextScene: SceneMode) => {
    const config = SCENE_CONFIGS[nextScene];
    setScene(nextScene);
    setRadius(config.defaultRadius);
    setOpenNowOnly(config.defaultOpenNowOnly);
    setParkingOnly(config.defaultParkingOnly);
    setGoodForChildrenOnly(config.defaultGoodForChildrenOnly);
    setExcludeChains(config.defaultExcludeChains);
    setMinReviewCount(config.defaultMinReviewCount);
    setSortBy(config.defaultSortBy);
  }, []);

  const handleForceRefresh = useCallback(() => {
    if (isLoading || isRefreshCooldown) return;
    startRefreshCooldown();
    fetchPlaces(coords, radius, genre, rankPreference, { forceRefresh: true });
  }, [
    isLoading,
    isRefreshCooldown,
    startRefreshCooldown,
    fetchPlaces,
    coords,
    radius,
    genre,
    rankPreference,
  ]);

  const handleRequestLocation = useCallback(() => {
    if (isLocating) return;

    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setLocationGuidance({
        title: "この端末・ブラウザでは位置情報を利用できません",
        description:
          "代わりに下の主要エリアボタン、または右上の駅選択から全国9,026駅を検索してください。",
        hint: "スマホの標準ブラウザ（Safari / Chrome）から HTTPS URL で開くと現在地検索が使えます。",
      });
      return;
    }

    if (
      typeof window !== "undefined" &&
      !window.isSecureContext &&
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1"
    ) {
      setLocationGuidance({
        title: "現在地取得には HTTPS 接続が必要です",
        description:
          "HTTP 環境ではブラウザのセキュリティ制限により GPS が動作しません。Vercel などの HTTPS 環境でご利用ください。",
        hint: "それまでは駅選択から周辺検索をお試しいただけます。",
      });
      return;
    }

    setIsLocating(true);
    setLocationGuidance(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextCoords: Coordinates = {
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
        };
        setCoords(nextCoords);
        setAreaLabel("現在地周辺");
        setIsUsingGps(true);
        setIsLocating(false);
      },
      (error) => {
        setIsLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          setLocationGuidance({
            title: "位置情報の利用が拒否されています",
            description:
              "ブラウザまたは端末の設定で位置情報がオフになっているため、現在は手動エリアで表示しています。",
            hint: "iPhone:「設定 > プライバシーとセキュリティ > 位置情報サービス > Safari」 / Android: アドレスバー左のアイコンから「位置情報」を許可してください。",
          });
        } else if (error.code === error.TIMEOUT) {
          setLocationGuidance({
            title: "現在地の取得がタイムアウトしました",
            description:
              "屋内や地下など GPS 電波が届きにくい場所の可能性があります。もう一度試すか、駅を選択してください。",
            hint: "Wi-Fi をオンにすると測位精度と速度が向上します。",
          });
        } else {
          setLocationGuidance({
            title: "現在地を取得できませんでした",
            description:
              "一時的に位置情報を取得できませんでした。下の主要エリアや全国駅検索からすぐにお店を探せます。",
            hint: "時間をおいて右上の「現在地」ボタンを再度お試しください。",
          });
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 60_000,
      }
    );
  }, [isLocating]);

  const handleSelectPresetArea = useCallback((area: PresetArea) => {
    setCoords(area.coords);
    setAreaLabel(area.label);
    setIsUsingGps(false);
    setLocationGuidance(null);
  }, []);

  const handleSelectGenre = useCallback((nextGenre: GenreKey) => {
    setGenre(nextGenre);
    if (nextGenre === "family_fast") {
      setExcludeChains(false);
    }
  }, []);

  // お気に入りトグル・メモ更新・削除
  const favoriteIds = useMemo(
    () => new Set(favorites.map((item) => item.id)),
    [favorites]
  );

  const handleToggleFavorite = useCallback(
    (place: RankedPlace) => {
      const result = toggleFavorite(place);
      setFavorites(result.favorites);
      showToast(
        result.isSaved
          ? `「${place.name}」を行きたいリストに保存しました`
          : `「${place.name}」をリストから外しました`
      );
    },
    [showToast]
  );

  const handleRemoveFavorite = useCallback((id: string) => {
    setFavorites(removeFavorite(id));
  }, []);

  const handleUpdateFavoriteMemo = useCallback((id: string, memo: string) => {
    setFavorites(updateFavoriteMemo(id, memo));
  }, []);

  // Web Share API / クリップボード共有（LINE等でワンタップ送信）
  const handleSharePlace = useCallback(
    async (place: RankedPlace) => {
      const shareText = buildShareText(place);
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        try {
          await navigator.share({
            title: `【GourmetRadar】${place.name}`,
            text: shareText,
            url: place.googleMapsUri,
          });
          return;
        } catch (err) {
          if ((err as Error).name === "AbortError") return;
        }
      }

      if (typeof navigator !== "undefined" && navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(shareText);
          showToast("共有テキストをコピーしました！LINE等に貼り付けできます");
          return;
        } catch {
          // fallback below
        }
      }

      showToast("共有テキストを準備できませんでした");
    },
    [showToast]
  );

  // クライアント側フィルタ＆シーン別ランキング＆こはる一言生成（API再通信なし）
  const rankedResult = useMemo(
    () =>
      filterAndSortPlaces(rawPlaces, coords, {
        scene,
        sortBy,
        openNowOnly,
        parkingOnly,
        goodForChildrenOnly,
        excludeChains,
        budgetFilter,
        minReviewCount,
      }),
    [
      rawPlaces,
      coords,
      scene,
      sortBy,
      openNowOnly,
      parkingOnly,
      goodForChildrenOnly,
      excludeChains,
      budgetFilter,
      minReviewCount,
    ]
  );

  // こはるにおまかせピックアップ
  const handleKoharuPick = useCallback(
    (reroll = false) => {
      const exclude = reroll ? pickedHistory : [];
      const picked = pickKoharuRecommendation(rankedResult.items, exclude);
      if (!picked) return;
      setPickedPlaceId(picked.id);
      setPickedHistory((prev) =>
        reroll ? [...prev.slice(-4), picked.id] : [picked.id]
      );
    },
    [rankedResult.items, pickedHistory]
  );

  const pickedIndex = useMemo(
    () => rankedResult.items.findIndex((p) => p.id === pickedPlaceId),
    [rankedResult.items, pickedPlaceId]
  );
  const pickedPlace = pickedIndex >= 0 ? rankedResult.items[pickedIndex] : null;

  const hasActiveClientFilters =
    openNowOnly ||
    parkingOnly ||
    goodForChildrenOnly ||
    excludeChains ||
    budgetFilter !== "all" ||
    minReviewCount > 0;

  return (
    <div className="min-h-dvh pb-14">
      <Header
        areaLabel={areaLabel}
        isUsingGps={isUsingGps}
        isLocating={isLocating}
        mode={mode}
        favoriteCount={favorites.length}
        onRequestLocation={handleRequestLocation}
        onOpenStationPicker={() => setStationPickerOpen(true)}
        onOpenFavorites={() => setFavoritesOpen(true)}
      />

      <SceneSelector
        scene={scene}
        disabled={isLoading}
        onSelectScene={handleSelectScene}
      />

      <StationPickerModal
        isOpen={stationPickerOpen}
        currentAreaLabel={areaLabel}
        isUsingGps={isUsingGps}
        onClose={() => setStationPickerOpen(false)}
        onSelectArea={handleSelectPresetArea}
      />

      <GenrePickerModal
        isOpen={genrePickerOpen}
        selectedGenre={genre}
        onClose={() => setGenrePickerOpen(false)}
        onSelectGenre={handleSelectGenre}
      />

      <FavoritesModal
        isOpen={favoritesOpen}
        favorites={favorites}
        onClose={() => setFavoritesOpen(false)}
        onRemove={handleRemoveFavorite}
        onUpdateMemo={handleUpdateFavoriteMemo}
      />

      <KoharuPickModal
        place={pickedPlace}
        rank={pickedPlace ? pickedIndex + 1 : null}
        canReroll={rankedResult.items.length > 1}
        onReroll={() => handleKoharuPick(true)}
        onClose={() => setPickedPlaceId(null)}
      />

      <SearchControls
        radius={radius}
        genre={genre}
        rankPreference={rankPreference}
        isLoading={isLoading}
        isRefreshCooldown={isRefreshCooldown}
        servedFromCache={servedFromCache}
        onChangeRadius={setRadius}
        onChangeGenre={handleSelectGenre}
        onChangeRankPreference={setRankPreference}
        onOpenGenrePicker={() => setGenrePickerOpen(true)}
        onSearch={handleForceRefresh}
      />

      {/* モックモード / 位置情報拒否時の案内UI */}
      <div className="mx-auto max-w-lg space-y-2 px-3.5 pt-3">
        {mode === "mock" && !mockBannerDismissed && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/95 p-3 text-amber-950 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div className="text-xs leading-relaxed">
                  <p className="font-bold text-amber-900">
                    現在はモックモード（v2全機能テスト用データ15件）で動作中
                  </p>
                  <p className="mt-0.5 text-[11px] text-amber-800">
                    L.O.残り25分・件数少なめ注意・現金のみ・駐車場＆子連れOK・全国チェーン店など全パターンを確認できます。
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMockBannerDismissed(true)}
                aria-label="モック案内を閉じる"
                className="rounded-full p-1 text-amber-700/70 hover:bg-amber-100 hover:text-amber-900"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMockGuideExpanded((prev) => !prev)}
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 hover:underline"
            >
              <span>実データへ切り替える設定方法</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  mockGuideExpanded ? "rotate-180" : ""
                }`}
              />
            </button>

            {mockGuideExpanded && (
              <ol className="mt-2 list-decimal space-y-1 rounded-xl bg-white/80 py-2 pl-6 pr-3 text-[11px] leading-relaxed text-stone-700">
                <li>
                  Google Cloud で <strong>Places API (New)</strong>{" "}
                  を有効化し API キーを取得します。
                </li>
                <li>
                  <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-[10px]">
                    .env.local
                  </code>
                  （本番は Vercel の Environment Variables）に{" "}
                  <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-[10px]">
                    GOOGLE_PLACES_API_KEY
                  </code>{" "}
                  と{" "}
                  <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-[10px]">
                    ENABLE_EXTENDED_FIELDS=true
                  </code>{" "}
                  を設定します。
                </li>
                <li>再起動または再デプロイで本番データに切り替わります。</li>
              </ol>
            )}
          </div>
        )}

        {locationGuidance && (
          <div className="rounded-2xl border border-orange-200 bg-white p-3.5 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <MapPinOff className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                <div>
                  <p className="text-xs font-extrabold text-stone-900">
                    {locationGuidance.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-stone-600">
                    {locationGuidance.description}
                  </p>
                  <p className="mt-1.5 rounded-lg bg-stone-50 px-2.5 py-1.5 text-[11px] leading-relaxed text-stone-500">
                    {locationGuidance.hint}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLocationGuidance(null)}
                aria-label="位置情報案内を閉じる"
                className="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-stone-500">
                クイック切替:
              </span>
              {PRESET_AREAS.slice(0, 4).map((area) => (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => handleSelectPresetArea(area)}
                  className="rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-800 transition hover:bg-brand-100 active:scale-95"
                >
                  {area.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setStationPickerOpen(true)}
                className="rounded-full bg-stone-900 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-stone-800 active:scale-95"
              >
                全国の駅から検索…
              </button>
            </div>
          </div>
        )}
      </div>

      <FilterSortBar
        sortBy={sortBy}
        openNowOnly={openNowOnly}
        parkingOnly={parkingOnly}
        goodForChildrenOnly={goodForChildrenOnly}
        excludeChains={excludeChains}
        excludedChainCount={rankedResult.excludedChainCount}
        budgetFilter={budgetFilter}
        minReviewCount={minReviewCount}
        shownCount={rankedResult.items.length}
        totalCount={rankedResult.totalCount}
        meanRating={rankedResult.meanRating}
        extendedFieldsEnabled={extendedFieldsEnabled}
        onChangeSortBy={setSortBy}
        onToggleOpenNowOnly={() => setOpenNowOnly((prev) => !prev)}
        onToggleParkingOnly={() => setParkingOnly((prev) => !prev)}
        onToggleGoodForChildrenOnly={() =>
          setGoodForChildrenOnly((prev) => !prev)
        }
        onToggleExcludeChains={() => setExcludeChains((prev) => !prev)}
        onChangeBudgetFilter={setBudgetFilter}
        onChangeMinReviewCount={setMinReviewCount}
      />

      {/* 表示切替（リスト / 地図）＆ こはるにおまかせバー */}
      {!errorMessage && !isLoading && rankedResult.items.length > 0 && (
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2 px-3.5 pt-3">
          <div
            className="inline-flex rounded-xl border border-stone-200 bg-white p-0.5 shadow-sm"
            role="group"
            aria-label="表示切替"
          >
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-bold transition ${
                viewMode === "list"
                  ? "bg-stone-900 text-white"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>リスト</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-bold transition ${
                viewMode === "map"
                  ? "bg-stone-900 text-white"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span>地図</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleKoharuPick(false)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-500 to-brand-600 px-3 text-xs font-extrabold text-white shadow-sm transition hover:from-brand-600 hover:to-brand-700 active:scale-95"
          >
            <Dices className="h-3.5 w-3.5" />
            <span>こはるにおまかせ！</span>
          </button>
        </div>
      )}

      {/* メイン結果リスト / 地図 */}
      <main className="mx-auto max-w-lg px-3.5 pt-3">
        {errorMessage && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-center">
            <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-red-100 text-red-600">
              <AlertCircle className="h-5 w-5" />
            </div>
            <p className="text-sm font-bold text-red-800">{errorMessage}</p>
            <button
              type="button"
              onClick={handleForceRefresh}
              disabled={isLoading || isRefreshCooldown}
              className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-xl bg-red-600 px-4 text-xs font-bold text-white transition hover:bg-red-700 disabled:opacity-60"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              再試行する
            </button>
          </div>
        )}

        {!errorMessage && isLoading && (
          <div className="space-y-3" aria-label="検索中" aria-busy="true">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {!errorMessage && !isLoading && rankedResult.items.length === 0 && (
          <div className="rounded-2xl border border-stone-200 bg-white px-5 py-10 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
              <UtensilsCrossed className="h-6 w-6" />
            </div>
            <p className="text-sm font-extrabold text-stone-800">
              条件に一致する飲食店が見つかりませんでした
            </p>
            <p className="mt-1 text-xs text-stone-500">
              {hasActiveClientFilters
                ? "絞り込み条件（営業中・駐車場・子連れ・チェーン除く・予算・最低件数）を緩めると表示される場合があります。"
                : "検索半径を広げるか、ジャンルを「すべて」に変更してみてください。"}
            </p>
            {hasActiveClientFilters && (
              <button
                type="button"
                onClick={() => {
                  setOpenNowOnly(false);
                  setParkingOnly(false);
                  setGoodForChildrenOnly(false);
                  setExcludeChains(false);
                  setBudgetFilter("all");
                  setMinReviewCount(0);
                }}
                className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand-600 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-brand-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                絞り込みをすべてリセット
              </button>
            )}
          </div>
        )}

        {!errorMessage && !isLoading && rankedResult.items.length > 0 && (
          viewMode === "map" ? (
            <DynamicMapView
              origin={coords}
              areaLabel={areaLabel}
              radius={radius}
              places={rankedResult.items}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
              onShare={handleSharePlace}
            />
          ) : (
            <ol className="space-y-3">
              {rankedResult.items.map((place, index) => (
                <li key={place.id}>
                  <PlaceCard
                    place={place}
                    rank={index + 1}
                    isFavorite={favoriteIds.has(place.id)}
                    onToggleFavorite={handleToggleFavorite}
                    onShare={handleSharePlace}
                  />
                </li>
              ))}
            </ol>
          )
        )}
      </main>

      {/* 共有・保存完了トースト */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-stone-900/95 px-4 py-2.5 text-xs font-bold text-white shadow-lg"
        >
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span className="whitespace-nowrap">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
