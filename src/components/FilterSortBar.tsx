"use client";

import { useState } from "react";
import {
  ArrowUpDown,
  Baby,
  Car,
  Clock,
  HelpCircle,
  SlidersHorizontal,
  Store,
  Wallet,
} from "lucide-react";
import {
  BUDGET_OPTIONS,
  MIN_REVIEW_OPTIONS,
  SORT_OPTIONS,
  type BudgetFilter,
  type MinReviewCount,
  type SortOption,
} from "@/lib/types";

interface FilterSortBarProps {
  sortBy: SortOption;
  openNowOnly: boolean;
  parkingOnly: boolean;
  goodForChildrenOnly: boolean;
  excludeChains: boolean;
  excludedChainCount: number;
  budgetFilter: BudgetFilter;
  minReviewCount: MinReviewCount;
  shownCount: number;
  totalCount: number;
  meanRating: number;
  extendedFieldsEnabled: boolean;
  onChangeSortBy: (sort: SortOption) => void;
  onToggleOpenNowOnly: () => void;
  onToggleParkingOnly: () => void;
  onToggleGoodForChildrenOnly: () => void;
  onToggleExcludeChains: () => void;
  onChangeBudgetFilter: (budget: BudgetFilter) => void;
  onChangeMinReviewCount: (count: MinReviewCount) => void;
}

export function FilterSortBar({
  sortBy,
  openNowOnly,
  parkingOnly,
  goodForChildrenOnly,
  excludeChains,
  excludedChainCount,
  budgetFilter,
  minReviewCount,
  shownCount,
  totalCount,
  meanRating,
  extendedFieldsEnabled,
  onChangeSortBy,
  onToggleOpenNowOnly,
  onToggleParkingOnly,
  onToggleGoodForChildrenOnly,
  onToggleExcludeChains,
  onChangeBudgetFilter,
  onChangeMinReviewCount,
}: FilterSortBarProps) {
  const [showBayesInfo, setShowBayesInfo] = useState(false);

  return (
    <section
      aria-label="絞り込みと並び替え"
      className="mx-auto max-w-lg px-3.5 pt-3"
    >
      <div className="space-y-2 rounded-2xl border border-stone-200/90 bg-white p-3 shadow-sm">
        {/* 即時フィルタトグル群（横スクロール対応） */}
        <div className="no-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5">
          <button
            type="button"
            role="switch"
            aria-checked={openNowOnly}
            onClick={onToggleOpenNowOnly}
            className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11px] font-bold transition active:scale-95 ${
              openNowOnly
                ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                : "border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>営業中のみ</span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={parkingOnly}
            onClick={onToggleParkingOnly}
            className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11px] font-bold transition active:scale-95 ${
              parkingOnly
                ? "border-teal-500 bg-teal-50 text-teal-800"
                : "border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Car className="h-3.5 w-3.5" />
            <span>駐車場あり</span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={goodForChildrenOnly}
            onClick={onToggleGoodForChildrenOnly}
            className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11px] font-bold transition active:scale-95 ${
              goodForChildrenOnly
                ? "border-pink-400 bg-pink-50 text-pink-800"
                : "border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Baby className="h-3.5 w-3.5" />
            <span>子連れOK</span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={excludeChains}
            onClick={onToggleExcludeChains}
            className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11px] font-bold transition active:scale-95 ${
              excludeChains
                ? "border-brand-500 bg-brand-50 text-brand-800"
                : "border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Store className="h-3.5 w-3.5" />
            <span>チェーン除く</span>
          </button>
        </div>

        {/* 予算フィルタ（API再通信なし） */}
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
          <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-stone-500">
            <Wallet className="h-3 w-3" />
            予算:
          </span>
          {BUDGET_OPTIONS.map((opt) => {
            const active = budgetFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeBudgetFilter(opt.value)}
                className={`h-7 shrink-0 rounded-full px-2.5 text-[11px] font-bold transition active:scale-95 ${
                  active
                    ? "bg-stone-800 text-white"
                    : "bg-stone-100 text-stone-600 hover:bg-stone-200/70"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* 最低口コミ件数 + ソート切替 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-stone-500">
              <SlidersHorizontal className="h-3 w-3" />
              件数:
            </span>
            {MIN_REVIEW_OPTIONS.map((opt) => {
              const active = minReviewCount === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeMinReviewCount(opt.value)}
                  className={`h-7 shrink-0 rounded-full px-2 text-[11px] font-bold transition active:scale-95 ${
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

          <div className="relative flex shrink-0 items-center">
            <ArrowUpDown className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-brand-600" />
            <select
              aria-label="並び替え"
              value={sortBy}
              onChange={(e) => onChangeSortBy(e.target.value as SortOption)}
              className="h-8 appearance-none rounded-full border border-stone-200 bg-stone-50 pl-7 pr-6 text-xs font-bold text-stone-800 outline-none transition focus:border-brand-500 focus:bg-white"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-2 text-[9px] text-stone-400">
              ▼
            </span>
          </div>
        </div>

        {/* サマリー & 判定解説 */}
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
                (チェーン{excludedChainCount}件除外)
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
            <span>査定ルール</span>
          </button>
        </div>

        {showBayesInfo && (
          <div className="space-y-1.5 rounded-xl bg-brand-50/80 p-2.5 text-[11px] leading-relaxed text-stone-700">
            <p>
              <strong>GourmetRadar v2 (Koharu Edition)</strong>{" "}
              は、ベイズ平均・L.O./中休み残り分数・実務トラップ（現金のみ／低件数リスク）・シーン別補正を組み合わせてランキングします。
            </p>
            <ul className="list-disc space-y-0.5 pl-4 text-[10px] text-stone-600">
              <li>残り45分以内の店舗は「L.O.・中休み注意」で警告表示</li>
              <li>
                ★4.7以上かつ20件未満は「件数少なめ注意」バッジで二重査定を推奨
              </li>
              <li>
                独自グルメ指数（3.00〜4.20）は Google データからの独自算出であり、食べログ公式点数ではありません
              </li>
              {!extendedFieldsEnabled && (
                <li className="text-amber-800">
                  現在 <code>ENABLE_EXTENDED_FIELDS=false</code>{" "}
                  のため、決済・駐車場・子連れ・予約情報は取得を省略しています
                </li>
              )}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
