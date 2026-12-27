"use client";

import {
  ChevronDown,
  Compass,
  Heart,
  Loader2,
  MapPin,
  Navigation,
} from "lucide-react";

interface HeaderProps {
  areaLabel: string;
  isUsingGps: boolean;
  isLocating: boolean;
  mode: "live" | "mock" | null;
  favoriteCount: number;
  onRequestLocation: () => void;
  onOpenStationPicker: () => void;
  onOpenFavorites: () => void;
}

export function Header({
  areaLabel,
  isUsingGps,
  isLocating,
  mode,
  favoriteCount,
  onRequestLocation,
  onOpenStationPicker,
  onOpenFavorites,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-lg px-3.5 py-2.5">
        <div className="flex items-center justify-between gap-1.5">
          {/* ブランドロゴ */}
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-sm">
              <Compass className="h-4 w-4" strokeWidth={2.4} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <h1 className="truncate text-sm font-extrabold tracking-tight text-stone-900 sm:text-base">
                  GourmetRadar
                </h1>
                {mode === "mock" && (
                  <span className="shrink-0 rounded-full border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold leading-none text-amber-800">
                    MOCK
                  </span>
                )}
              </div>
              <p className="truncate text-[10px] font-medium text-stone-500">
                v2 Koharu Edition
              </p>
            </div>
          </div>

          {/* 行きたい♡ & 現在地 & 全国駅選択 */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onOpenFavorites}
              aria-label={`行きたいリスト（${favoriteCount}件）`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-stone-50 text-stone-600 transition hover:bg-rose-50 hover:text-rose-500 active:scale-95"
            >
              <Heart
                className={`h-4 w-4 ${favoriteCount > 0 ? "text-rose-500" : ""}`}
                fill={favoriteCount > 0 ? "currentColor" : "none"}
              />
              {favoriteCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white tabular-nums">
                  {favoriteCount > 99 ? "99+" : favoriteCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onRequestLocation}
              disabled={isLocating}
              aria-label="現在地を取得"
              className={`inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-xs font-bold transition active:scale-95 ${
                isUsingGps
                  ? "bg-brand-600 text-white shadow-sm"
                  : "border border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100"
              } disabled:opacity-60`}
            >
              {isLocating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Navigation className="h-3.5 w-3.5" />
              )}
              <span>現在地</span>
            </button>

            <button
              type="button"
              onClick={onOpenStationPicker}
              aria-label="全国の駅から選択"
              className="inline-flex h-9 max-w-[118px] items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 active:scale-95 sm:max-w-[140px]"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" />
              <span className="truncate">{areaLabel}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-stone-400" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
