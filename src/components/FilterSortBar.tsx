"use client";

import { useState } from "react";
import { ArrowUpDown, Clock, HelpCircle, SlidersHorizontal } from "lucide-react";
import {
  MIN_REVIEW_OPTIONS,
  SORT_OPTIONS,
  type MinReviewCount,
  type SortOption,
} from "@/lib/types";

interface FilterSortBarProps {
  sortBy: SortOption;
  openNowOnly: boolean;
  minReviewCount: MinReviewCount;
  shownCount: number;
  totalCount: number;
  meanRating: number;
  onChangeSortBy: (sort: SortOption) => void;
  onToggleOpenNowOnly: () => void;
  onChangeMinReviewCount: (count: MinReviewCount) => void;
}

export function FilterSortBar({
  sortBy,
  openNowOnly,
  minReviewCount,
  shownCount,
  totalCount,
  meanRating,
  onChangeSortBy,
  onToggleOpenNowOnly,
  onChangeMinReviewCount,
}: FilterSortBarProps) {
  const [showBayesInfo, setShowBayesInfo] = useState(false);

  return (
    <section
      aria-label="絞り込みと並び替え"
      className="mx-auto max-w-lg px-3.5 pt-3"
    >
      <div className="space-y-2.5 rounded-2xl border border-stone-200/90 bg-white p-3 shadow-sm">
        {/* 営業中トグル & ソート切替 */}
        <div className="flex items-center justify-between gap-2">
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

        {/* サマリー & ベイズ平均の説明 */}
        <div className="flex items-center justify-between border-t border-stone-100 pt-2 text-[11px] text-stone-500">
          <div className="flex items-center gap-2 tabular-nums">
            <span>
              <strong className="font-extrabold text-stone-800">
                {shownCount}
              </strong>{" "}
              / {totalCount}件を表示
            </span>
            {totalCount > 0 && (
              <span className="text-stone-400">
                エリア平均 ★{meanRating.toFixed(2)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowBayesInfo((prev) => !prev)}
            className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>信頼度順とは</span>
          </button>
        </div>

        {showBayesInfo && (
          <div className="rounded-xl bg-brand-50/80 p-2.5 text-[11px] leading-relaxed text-stone-700">
            口コミ件数が極端に少ない高評価店（例：★4.9・数件）よりも、十分な口コミ数に裏付けられた高評価店を上位に表示するため、
            <strong>ベイズ平均（重み定数 m=30）</strong>
            で信頼度スコアを算出しています。絞り込みや並び替えは通信なしで即時反映されます。
          </div>
        )}
      </div>
    </section>
  );
}
