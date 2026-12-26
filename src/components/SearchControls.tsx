"use client";

import { useMemo } from "react";
import { DatabaseZap, LayoutGrid, Loader2, RefreshCw } from "lucide-react";
import {
  GENRE_OPTIONS,
  RADIUS_OPTIONS,
  type GenreKey,
  type RankPreference,
} from "@/lib/types";

interface SearchControlsProps {
  radius: number;
  genre: GenreKey;
  rankPreference: RankPreference;
  isLoading: boolean;
  isRefreshCooldown: boolean;
  servedFromCache: boolean;
  onChangeRadius: (radius: number) => void;
  onChangeGenre: (genre: GenreKey) => void;
  onChangeRankPreference: (pref: RankPreference) => void;
  onOpenGenrePicker: () => void;
  onSearch: () => void;
}

export function SearchControls({
  radius,
  genre,
  rankPreference,
  isLoading,
  isRefreshCooldown,
  servedFromCache,
  onChangeRadius,
  onChangeGenre,
  onChangeRankPreference,
  onOpenGenrePicker,
  onSearch,
}: SearchControlsProps) {
  const isRefreshDisabled = isLoading || isRefreshCooldown;

  // 横スクロールバーには人気ジャンル＋現在選択中のジャンルを常に表示
  const visibleGenres = useMemo(() => {
    const featured = GENRE_OPTIONS.filter((item) => item.featured);
    const hasSelected = featured.some((item) => item.key === genre);
    if (hasSelected) return featured;
    const selectedOption = GENRE_OPTIONS.find((item) => item.key === genre);
    if (!selectedOption) return featured;
    // 「すべて」の直後に選択中ジャンルをピン留め表示
    return [featured[0], selectedOption, ...featured.slice(1)];
  }, [genre]);

  return (
    <section
      aria-label="検索条件"
      className="border-b border-stone-200/80 bg-white"
    >
      <div className="mx-auto max-w-lg space-y-2.5 px-3.5 py-3">
        {/* ジャンルチップ（全ジャンルボタン + 横スクロール） */}
        <div className="no-scrollbar -mx-3.5 flex gap-1.5 overflow-x-auto px-3.5 pb-0.5">
          <button
            type="button"
            disabled={isLoading}
            onClick={onOpenGenrePicker}
            aria-label="全ジャンルから選択"
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-brand-300 bg-brand-50 px-3 text-xs font-extrabold text-brand-800 transition hover:bg-brand-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>全{GENRE_OPTIONS.length}種</span>
          </button>

          {visibleGenres.map((item) => {
            const active = genre === item.key;
            return (
              <button
                key={item.key}
                type="button"
                disabled={isLoading}
                onClick={() => onChangeGenre(item.key)}
                className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3.5 text-xs font-bold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 ${
                  active
                    ? "bg-brand-600 text-white shadow-sm"
                    : "border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100"
                }`}
              >
                <span aria-hidden="true">{item.emoji}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* 半径チップ + API優先度 + 再検索ボタン */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="inline-flex items-center rounded-xl bg-stone-100 p-1"
            role="group"
            aria-label="検索半径"
          >
            {RADIUS_OPTIONS.map((opt) => {
              const active = radius === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={isLoading}
                  onClick={() => onChangeRadius(opt.value)}
                  className={`h-8 rounded-lg px-2.5 text-xs font-bold tabular-nums transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    active
                      ? "bg-white text-brand-700 shadow-sm"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isLoading}
              onClick={() =>
                onChangeRankPreference(
                  rankPreference === "POPULARITY" ? "DISTANCE" : "POPULARITY"
                )
              }
              title="Places APIの取得優先順を切替"
              className="inline-flex h-9 items-center rounded-xl border border-stone-200 bg-stone-50 px-2.5 text-[11px] font-semibold text-stone-600 transition hover:bg-stone-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              取得: {rankPreference === "POPULARITY" ? "人気重視" : "距離重視"}
            </button>

            <button
              type="button"
              onClick={onSearch}
              disabled={isRefreshDisabled}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-stone-800 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>{isLoading ? "検索中" : "再検索"}</span>
            </button>
          </div>
        </div>

        {/* キャッシュ節約インジケーター */}
        {servedFromCache && !isLoading && (
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
            <DatabaseZap className="h-3.5 w-3.5 shrink-0" />
            <span>
              5分以内のキャッシュを表示中（重複API呼び出しを自動節約しています）
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
