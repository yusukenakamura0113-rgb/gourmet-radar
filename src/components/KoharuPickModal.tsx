"use client";

import { useEffect } from "react";
import {
  Dices,
  ExternalLink,
  Footprints,
  MapPin,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  buildTabelogSearchUrl,
  formatDistance,
  formatPriceLevel,
} from "@/lib/ranking";
import type { RankedPlace } from "@/lib/types";

interface KoharuPickModalProps {
  place: RankedPlace | null;
  rank: number | null;
  canReroll: boolean;
  onReroll: () => void;
  onClose: () => void;
}

export function KoharuPickModal({
  place,
  rank,
  canReroll,
  onReroll,
  onClose,
}: KoharuPickModalProps) {
  useEffect(() => {
    if (!place) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [place, onClose]);

  if (!place) return null;

  const priceText = formatPriceLevel(place.priceLevel);
  const tabelogUrl = buildTabelogSearchUrl(place.name, place.address);
  const directionSuffix = place.compassDirection
    ? `・${place.compassDirection}`
    : "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="こはるのおまかせピックアップ"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        {/* 上部バナー */}
        <div className="bg-gradient-to-r from-brand-500 to-brand-600 px-4 py-3.5 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 items-center rounded-full bg-white/20 px-2.5 text-xs font-extrabold backdrop-blur-sm">
                <Sparkles className="mr-1 h-3.5 w-3.5" />
                こはるにおまかせ！
              </span>
              {rank !== null && (
                <span className="text-xs font-bold text-brand-100">
                  現在 {rank} 位の候補
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="閉じる"
              className="rounded-full p-1 text-white/80 hover:bg-white/20 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-xs font-bold leading-relaxed text-brand-50">
            「迷ってるなら、今日はここにしとき！うちが自信持って推すで〜！」
          </p>
        </div>

        {/* 店舗詳細 */}
        <div className="p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {place.primaryTypeDisplayName && (
              <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-800">
                {place.primaryTypeDisplayName}
              </span>
            )}
            {priceText && (
              <span className="rounded-md border border-stone-200 px-1.5 py-0.5 text-[11px] font-extrabold text-stone-700">
                {priceText}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-bold text-stone-700 tabular-nums">
              <Footprints className="h-3 w-3 text-brand-600" />
              {formatDistance(place.distanceMeters)}（徒歩{place.walkingMinutes}
              分{directionSuffix}）
            </span>
          </div>

          <h3 className="mt-2 text-lg font-black leading-snug text-stone-900">
            {place.name}
          </h3>

          <div className="mt-2.5 flex items-center gap-3 rounded-xl bg-stone-50 px-3 py-2.5">
            <div>
              <span className="block text-[9px] font-bold text-stone-500">
                独自グルメ指数
              </span>
              <span className="text-2xl font-black text-red-600 tabular-nums">
                {place.gourmetIndex.toFixed(2)}
              </span>
            </div>
            <div className="h-8 w-px bg-stone-200" />
            <div className="text-xs text-stone-600 tabular-nums">
              {place.rating !== null ? (
                <>
                  <p className="font-extrabold text-stone-800">
                    Google ★{place.rating.toFixed(1)}（
                    {place.userRatingCount.toLocaleString("ja-JP")}件）
                  </p>
                  <p className="text-[11px] text-stone-500">
                    ベイズスコア {place.bayesianScore.toFixed(2)}
                  </p>
                </>
              ) : (
                <p className="font-bold text-stone-400">評価なし</p>
              )}
            </div>
          </div>

          <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-brand-200 bg-brand-50/70 px-3 py-2">
            <span className="mt-0.5 inline-flex h-5 shrink-0 items-center rounded-full bg-brand-600 px-2 text-[10px] font-extrabold text-white">
              こはる
            </span>
            <p className="text-xs font-medium leading-relaxed text-stone-800">
              {place.koharuComment}
            </p>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2">
            <a
              href={place.googleMapsUri}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-1 rounded-xl bg-brand-600 px-3 text-xs font-bold text-white shadow-sm transition hover:bg-brand-700"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>ここへ行く</span>
              <ExternalLink className="h-3 w-3 opacity-80" />
            </a>
            <a
              href={tabelogUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs font-bold text-stone-800 transition hover:bg-stone-100"
            >
              <Search className="h-3.5 w-3.5 text-brand-600" />
              <span>食べログ査定</span>
            </a>
          </div>

          {canReroll && (
            <button
              type="button"
              onClick={onReroll}
              className="mt-2.5 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-brand-200 bg-white text-xs font-bold text-brand-700 transition hover:bg-brand-50 active:scale-[0.98]"
            >
              <Dices className="h-4 w-4" />
              <span>別の候補をもう1回えらぶ</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
