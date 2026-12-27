"use client";

import {
  AlertTriangle,
  Baby,
  Banknote,
  CalendarCheck,
  Car,
  CreditCard,
  ExternalLink,
  Footprints,
  Heart,
  MapPin,
  MessageSquareText,
  Newspaper,
  ParkingCircle,
  Search,
  Share2,
  Sparkles,
  Star,
  Timer,
  Trophy,
} from "lucide-react";
import {
  buildCoinParkingUrl,
  buildLatestStatusSearchUrl,
  buildTabelogSearchUrl,
  formatDistance,
  formatPriceLevel,
} from "@/lib/ranking";
import type { OpeningStatusResult, RankedPlace } from "@/lib/types";

interface PlaceCardProps {
  place: RankedPlace;
  rank: number;
  isFavorite: boolean;
  onToggleFavorite: (place: RankedPlace) => void;
  onShare: (place: RankedPlace) => void;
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

function OpeningStatusBadge({
  openingStatus,
}: {
  openingStatus: OpeningStatusResult;
}) {
  switch (openingStatus.status) {
    case "OPEN":
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          営業中
          {openingStatus.nextCloseTimeJst && (
            <span className="font-normal text-emerald-600 tabular-nums">
              〜{openingStatus.nextCloseTimeJst}
            </span>
          )}
        </span>
      );
    case "CLOSING_SOON":
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-extrabold text-amber-900 tabular-nums">
          <Timer className="h-3 w-3 text-amber-600" />
          {openingStatus.minutesUntilClose !== null
            ? `残り${openingStatus.minutesUntilClose}分・L.O.注意`
            : "まもなく終了・L.O.注意"}
        </span>
      );
    case "CLOSED":
      return (
        <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-500">
          中休み・時間外
        </span>
      );
    case "UNKNOWN":
      return (
        <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-400">
          営業時間要確認
        </span>
      );
  }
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

export function PlaceCard({
  place,
  rank,
  isFavorite,
  onToggleFavorite,
  onShare,
}: PlaceCardProps) {
  const priceText = formatPriceLevel(place.priceLevel);
  const distanceText = formatDistance(place.distanceMeters);
  const directionSuffix = place.compassDirection
    ? `・${place.compassDirection}`
    : "";
  const tabelogUrl = buildTabelogSearchUrl(place.name, place.address);
  const coinParkingUrl = buildCoinParkingUrl(
    place.location.lat,
    place.location.lng
  );
  const latestStatusUrl = buildLatestStatusSearchUrl(place.name);
  const isHighGourmet = place.gourmetIndex >= 3.5;

  const isCashOnly = place.payment?.cashOnly === true;
  const acceptsCard =
    !isCashOnly && place.payment?.acceptsCreditCards === true;
  const hasParking = place.parking?.hasParking === true;
  const isFreeParking = place.parking?.freeParking === true;
  const isChildFriendly = place.goodForChildren === true;
  const isReservable = place.reservable === true;

  const hasAnyExtendedBadge =
    isCashOnly ||
    acceptsCard ||
    hasParking ||
    isChildFriendly ||
    isReservable;

  const hasNoExtendedData =
    place.payment === null &&
    place.parking === null &&
    place.goodForChildren === null &&
    place.reservable === null;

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
      {/* 上段: 順位・ジャンル・営業ステータス・♡保存・共有 */}
      <div className="mb-1.5 flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <RankBadge rank={rank} />

          {place.primaryTypeDisplayName && (
            <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-800">
              {place.primaryTypeDisplayName}
            </span>
          )}

          {place.isMajorChain && (
            <span className="rounded-md bg-stone-200/80 px-1.5 py-0.5 text-[10px] font-bold text-stone-600">
              チェーン
            </span>
          )}

          <OpeningStatusBadge openingStatus={place.openingStatus} />
        </div>

        {/* 保存 & 共有ボタン */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onToggleFavorite(place)}
            aria-label={
              isFavorite
                ? `${place.name}を行きたいリストから削除`
                : `${place.name}を行きたいリストに保存`
            }
            aria-pressed={isFavorite}
            className={`flex h-8 w-8 items-center justify-center rounded-full border transition active:scale-90 ${
              isFavorite
                ? "border-rose-200 bg-rose-50 text-rose-500"
                : "border-stone-200 bg-stone-50 text-stone-400 hover:bg-rose-50 hover:text-rose-500"
            }`}
          >
            <Heart
              className="h-4 w-4"
              fill={isFavorite ? "currentColor" : "none"}
            />
          </button>

          <button
            type="button"
            onClick={() => onShare(place)}
            aria-label={`${place.name}を共有`}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 bg-stone-50 text-stone-500 transition hover:bg-stone-100 hover:text-stone-800 active:scale-90"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 店名 & 距離・徒歩分数・方角 */}
      <h2 className="text-[17px] font-extrabold leading-snug text-stone-900">
        {place.name}
      </h2>

      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-stone-600">
        <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-bold text-stone-700 tabular-nums">
          <Footprints className="h-3 w-3 text-brand-600" />
          {distanceText}・徒歩{place.walkingMinutes}分{directionSuffix}
        </span>
        {place.address && (
          <span
            className="min-w-0 flex-1 truncate text-[11px] text-stone-500"
            title={place.address}
          >
            {place.address}
          </span>
        )}
      </div>

      {/* 独自グルメ指数 + Google星評価・口コミ件数・ベイズスコア・価格帯 */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-stone-50/90 px-3 py-2">
        <div className="flex items-center gap-3">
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

          {place.rating !== null ? (
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-1.5">
                <StarMeter rating={place.rating} />
                <span className="text-xs font-extrabold text-stone-700 tabular-nums">
                  {place.rating.toFixed(1)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-stone-500 tabular-nums">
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

        <div className="flex items-center gap-1.5">
          {place.isLowSampleRisk && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
              <AlertTriangle className="h-3 w-3 text-amber-600" />
              件数少なめ注意
            </span>
          )}
          {priceText && (
            <span className="rounded-lg border border-stone-200 bg-white px-2 py-0.5 text-xs font-extrabold tracking-wider text-stone-700">
              {priceText}
            </span>
          )}
        </div>
      </div>

      {/* 実務トラップ＆設備バッジ */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {isCashOnly && (
          <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-extrabold text-rose-700">
            <Banknote className="h-3 w-3" />
            現金のみ注意
          </span>
        )}
        {acceptsCard && (
          <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
            <CreditCard className="h-3 w-3" />
            カード可
          </span>
        )}
        {isReservable && (
          <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
            <CalendarCheck className="h-3 w-3" />
            予約可
          </span>
        )}
        {hasParking && (
          <span className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-700">
            <Car className="h-3 w-3" />
            {isFreeParking ? "駐車場あり(無料)" : "駐車場あり"}
          </span>
        )}
        {isChildFriendly && (
          <span className="inline-flex items-center gap-1 rounded-md bg-pink-50 px-2 py-0.5 text-[11px] font-bold text-pink-700">
            <Baby className="h-3 w-3" />
            子連れOK
          </span>
        )}
        {!hasAnyExtendedBadge && hasNoExtendedData && (
          <span className="text-[10px] text-stone-400">
            決済・駐車場・設備情報: 未取得（現地要確認）
          </span>
        )}
      </div>

      {/* 天満こはるの一言コメント枠 */}
      <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-brand-200/70 bg-brand-50/60 px-2.5 py-2">
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex h-6 shrink-0 items-center justify-center rounded-full bg-brand-600 px-2 text-[10px] font-extrabold text-white shadow-sm"
        >
          こはる
        </span>
        <p className="text-xs font-medium leading-relaxed text-stone-800">
          {place.koharuComment}
        </p>
      </div>

      {/* 4つのワンタップ外部導線（2x2 グリッド） */}
      <div className="mt-2.5 grid grid-cols-2 gap-1.5">
        <a
          href={place.googleMapsUri}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-brand-600 px-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-brand-700 active:scale-[0.98]"
        >
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span>Googleマップ</span>
          <ExternalLink className="h-3 w-3 shrink-0 opacity-80" />
        </a>

        <a
          href={tabelogUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-brand-200 bg-brand-50/70 px-2.5 text-xs font-bold text-brand-900 transition hover:bg-brand-100 active:scale-[0.98]"
        >
          <Search className="h-3.5 w-3.5 shrink-0 text-brand-600" />
          <span>食べログ査定</span>
        </a>

        <a
          href={coinParkingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-2.5 text-xs font-bold text-stone-700 transition hover:bg-stone-100 active:scale-[0.98]"
        >
          <ParkingCircle className="h-3.5 w-3.5 shrink-0 text-teal-600" />
          <span>周辺コインP</span>
        </a>

        <a
          href={latestStatusUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-2.5 text-xs font-bold text-stone-700 transition hover:bg-stone-100 active:scale-[0.98]"
        >
          <Newspaper className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>最新・売切確認</span>
        </a>
      </div>
    </article>
  );
}
