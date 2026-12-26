"use client";

import {
  ExternalLink,
  MapPin,
  MessageSquareText,
  Search,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import {
  buildTabelogSearchUrl,
  formatDistance,
  formatPriceLevel,
} from "@/lib/ranking";
import type { RankedPlace } from "@/lib/types";

interface PlaceCardProps {
  place: RankedPlace;
  rank: number;
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-500 px-2 py-0.5 text-xs font-extrabold text-white shadow-sm tabular-nums">
        <Trophy className="h-3 w-3" />
        1位
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-slate-500 to-slate-400 px-2 py-0.5 text-xs font-extrabold text-white shadow-sm tabular-nums">
        <Trophy className="h-3 w-3" />
        2位
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-orange-700 to-amber-700 px-2 py-0.5 text-xs font-extrabold text-white shadow-sm tabular-nums">
        <Trophy className="h-3 w-3" />
        3位
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-lg bg-stone-100 px-2 py-0.5 text-xs font-bold text-stone-600 tabular-nums">
      {rank}位
    </span>
  );
}

function StarMeter({ rating }: { rating: number }) {
  return (
    <div
      className="flex items-center gap-0.5"
      aria-label={`Google 星評価 ${rating.toFixed(1)}`}
    >
      {[1, 2, 3, 4, 5].map((starIndex) => {
        const fillPercent = Math.max(
          0,
          Math.min(100, (rating - (starIndex - 1)) * 100)
        );
        return (
          <span key={starIndex} className="relative inline-block h-3.5 w-3.5">
            <Star className="h-3.5 w-3.5 text-stone-200" fill="currentColor" />
            {fillPercent > 0 && (
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${fillPercent}%` }}
              >
                <Star
                  className="h-3.5 w-3.5 text-amber-400"
                  fill="currentColor"
                />
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

export function PlaceCard({ place, rank }: PlaceCardProps) {
  const priceText = formatPriceLevel(place.priceLevel);
  const distanceText = formatDistance(place.distanceMeters);
  const tabelogUrl = buildTabelogSearchUrl(place.name, place.address);
  const isHighGourmet = place.gourmetIndex >= 3.5;

  const topAccentBorder =
    rank === 1
      ? "border-amber-300 ring-1 ring-amber-200/70"
      : rank === 2
        ? "border-slate-300"
        : rank === 3
          ? "border-orange-200"
          : "border-stone-200/90";

  return (
    <article
      className={`rounded-2xl border bg-white p-3.5 shadow-sm transition ${topAccentBorder}`}
    >
      {/* 上段: 順位バッジ・ジャンル・チェーン・営業状態・距離 */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <RankBadge rank={rank} />

          {place.primaryTypeDisplayName && (
            <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-800">
              {place.primaryTypeDisplayName}
            </span>
          )}

          {place.isChain && (
            <span className="rounded-md bg-stone-200/80 px-1.5 py-0.5 text-[10px] font-bold text-stone-600">
              チェーン
            </span>
          )}

          {place.openNow === true && (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              営業中
            </span>
          )}
          {place.openNow === false && (
            <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-500">
              営業時間外
            </span>
          )}
          {place.openNow === null && (
            <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-400">
              営業時間不明
            </span>
          )}
        </div>

        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-stone-100 px-2 py-0.5 text-xs font-bold text-stone-700 tabular-nums">
          <MapPin className="h-3 w-3 text-brand-600" />
          {distanceText}
        </span>
      </div>

      {/* 店名 */}
      <h2 className="text-[17px] font-extrabold leading-snug text-stone-900">
        {place.name}
      </h2>

      {/* 食べログ風 独自グルメ指数 + Google星評価・口コミ件数・価格帯 */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-stone-50/90 px-3 py-2">
        <div className="flex items-center gap-3">
          {/* 独自グルメ指数（3.00〜4.20 帯） */}
          <div className="flex flex-col">
            <span className="text-[9px] font-bold leading-none text-stone-500">
              独自グルメ指数
            </span>
            <div className="mt-0.5 flex items-baseline gap-1">
              <span
                className={`text-2xl font-black leading-none tracking-tight tabular-nums ${
                  isHighGourmet ? "text-red-600" : "text-brand-600"
                }`}
              >
                {place.gourmetIndex.toFixed(2)}
              </span>
              {isHighGourmet && (
                <span className="inline-flex items-center gap-0.5 rounded bg-red-50 px-1 py-0.5 text-[9px] font-extrabold text-red-700">
                  <Sparkles className="h-2.5 w-2.5" />
                  名店帯
                </span>
              )}
            </div>
          </div>

          <div className="h-8 w-px bg-stone-200/80" aria-hidden="true" />

          {/* Google 星評価・口コミ件数・ベイズ参考値 */}
          {place.rating !== null ? (
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-1.5">
                <StarMeter rating={place.rating} />
                <span className="text-xs font-extrabold text-stone-700 tabular-nums">
                  {place.rating.toFixed(1)}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-stone-500 tabular-nums">
                <span className="inline-flex items-center gap-0.5 font-bold text-stone-700">
                  <MessageSquareText className="h-3 w-3 text-stone-400" />
                  {place.userRatingCount.toLocaleString("ja-JP")}件
                </span>
                <span className="text-[10px] text-stone-400">
                  ベイズ {place.bayesianScore.toFixed(2)}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-400">
              <span>評価なし</span>
            </div>
          )}
        </div>

        {priceText && (
          <span className="rounded-lg border border-stone-200 bg-white px-2 py-0.5 text-xs font-extrabold tracking-wider text-stone-700">
            {priceText}
          </span>
        )}
      </div>

      {/* 住所 */}
      {place.address && (
        <p className="mt-2 truncate text-xs text-stone-500" title={place.address}>
          {place.address}
        </p>
      )}

      {/* アクションボタン（片手操作しやすい2カラム） */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <a
          href={place.googleMapsUri}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-3 text-xs font-bold text-white shadow-sm transition hover:bg-brand-700 active:scale-[0.98]"
        >
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span>Googleマップで開く</span>
          <ExternalLink className="h-3 w-3 shrink-0 opacity-80" />
        </a>

        <a
          href={tabelogUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs font-bold text-stone-700 transition hover:bg-stone-100 active:scale-[0.98]"
        >
          <Search className="h-3.5 w-3.5 shrink-0 text-brand-600" />
          <span>食べログで検索</span>
        </a>
      </div>
    </article>
  );
}
