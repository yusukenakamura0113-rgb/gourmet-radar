"use client";

import { useState } from "react";
import {
  ArrowUpDown,
  Clock,
  HelpCircle,
  SlidersHorizontal,
  Store,
} from "lucide-react";
import {
  MIN_REVIEW_OPTIONS,
  SORT_OPTIONS,
  type MinReviewCount,
  type SortOption,
} from "@/lib/types";

interface FilterSortBarProps {
  sortBy: SortOption;
  openNowOnly: boolean;
  excludeChains: boolean;
  excludedChainCount: number;
  minReviewCount: MinReviewCount;
  shownCount: number;
  totalCount: number;
  meanRating: number;
  onChangeSortBy: (sort: SortOption) => void;
  onToggleOpenNowOnly: () => void;
  onToggleExcludeChains: () => void;
  onChangeMinReviewCount: (count: MinReviewCount) => void;
}

export function FilterSortBar({
  sortBy,
  openNowOnly,
  excludeChains,
  excludedChainCount,
  minReviewCount,
  shownCount,
  totalCount,
  meanRating,
  onChangeSortBy,
  onToggleOpenNowOnly,
  onToggleExcludeChains,
  onChangeMinReviewCount,
}: FilterSortBarProps) {
  const [showBayesInfo, setShowBayesInfo] = useState(false);

  return (
    <section
      aria-label="絞り込みと並び替え"
      className="mx-auto max-w-lg px-3.5 pt-3"
    >
      <div className="space-y-2.5 rounded-2xl border border-stone-200/90 bg-white p-3 shadow-sm">
        {/* 営業中トグル & チェーン除外トグル & ソート切替 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              role="switch"
              aria-checked={openNowOnly}
              onClick={onToggleOpenNowOnly}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition active:scale-95 ${
                openNowOnly
                  ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                  : "border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  openNowOnly ? "bg-emerald-500" : "bg-stone-300"
                }`}
              />
              <Clock className="h-3.5 w-3.5" />
              <span>営業中のみ</span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={excludeChains}
              onClick={onToggleExcludeChains}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition active:scale-95 ${
                excludeChains
                  ? "border-brand-500 bg-brand-50 text-brand-800"
                  : "border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  excludeChains ? "bg-brand-500" : "bg-stone-300"
                }`}
              />
              <Store className="h-3.5 w-3.5" />
              <span>チェーン除く</span>
            </button>
          </div>

          <div className="relative flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-brand-600" />
            <select
              aria-label="並び替え"
              value={sortBy}
              onChange={(e) => onChangeSortBy(e.target.value as SortOption)}
              className="h-9 appearance-none rounded-full border border-stone-200 bg-stone-50 pl-8 pr-7 text-xs font-bold text-stone-800 outline-none transition focus:border-brand-500 focus:bg-white"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-2.5 text-[10px] text-stone-400">
              ▼
            </span>
          </div>
        </div>

        {/* 最低口コミ件数フィルタ */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-stone-500">
            <SlidersHorizontal className="h-3 w-3" />
            口コミ:
          </span>
          {MIN_REVIEW_OPTIONS.map((opt) => {
            const active = minReviewCount === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeMinReviewCount(opt.value)}
                className={`h-7 shrink-0 rounded-full px-2.5 text-[11px] font-bold transition active:scale-95 ${
                  active
                    ? "bg-brand-100 text-brand-800 ring-1 ring-brand-400"
                    : "bg-stone-100 text-stone-600 hover:bg-stone-200/70"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* サマリー & グルメ指数の説明 */}
        <div className="flex items-center justify-between border-t border-stone-100 pt-2 text-[11px] text-stone-500">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
            <span>
              <strong className="font-extrabold text-stone-800">
                {shownCount}
              </strong>{" "}
              / {totalCount}件を表示
            </span>
            {excludedChainCount > 0 && (
              <span className="text-brand-700">
                (チェーン{excludedChainCount}件除外中)
              </span>
            )}
            {totalCount > 0 && (
              <span className="text-stone-400">
                平均 ★{meanRating.toFixed(2)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowBayesInfo((prev) => !prev)}
            className="inline-flex shrink-0 items-center gap-1 font-semibold text-brand-700 hover:underline"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>グルメ指数とは</span>
          </button>
        </div>

        {showBayesInfo && (
          <div className="space-y-1.5 rounded-xl bg-brand-50/80 p-2.5 text-[11px] leading-relaxed text-stone-700">
            <p>
              <strong>独自グルメ指数（3.00〜4.20）</strong>は、Google
              マップの評価と口コミ件数から、個人経営の名店が上位に出やすいよう調整した独自スコアです（3.05＝標準 / 3.50超＝名店ライン）。
            </p>
            <ul className="list-disc space-y-0.5 pl-4 text-[10px] text-stone-600">
              <li>
                口コミ100件超の加点を対数圧縮し、数千件の大手チェーンが地元名店を押し潰さないよう補正
              </li>
              <li>
                主要飲食チェーンを自動判定（トグルで即除外・表示時も控えめ補正）
              </li>
              <li>
                ※食べログ公式の点数ではなく、Google データをもとに算出した独自指標です
              </li>
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
