"use client";

import { useEffect } from "react";
import {
  ExternalLink,
  Heart,
  MapPin,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { FavoritePlace } from "@/lib/favorites";
import { buildTabelogSearchUrl, formatPriceLevel } from "@/lib/ranking";

interface FavoritesModalProps {
  isOpen: boolean;
  favorites: FavoritePlace[];
  onClose: () => void;
  onRemove: (id: string) => void;
  onUpdateMemo: (id: string, memo: string) => void;
}

export function FavoritesModal({
  isOpen,
  favorites,
  onClose,
  onRemove,
  onUpdateMemo,
}: FavoritesModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="行きたいリスト"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:h-[78dvh] sm:rounded-3xl">
        {/* ヘッダー */}
        <div className="flex shrink-0 items-center justify-between border-b border-stone-200 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
              <Heart className="h-4 w-4" fill="currentColor" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-stone-900">
                行きたいリスト（{favorites.length}件）
              </h2>
              <p className="text-[11px] text-stone-500">
                このスマホ端末内に保存されます（DB不要）
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="行きたいリストを閉じる"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-stone-100 text-stone-600 transition hover:bg-stone-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 一覧 */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {favorites.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-stone-50 px-5 py-10 text-center">
              <Heart className="mx-auto mb-2.5 h-8 w-8 text-stone-300" />
              <p className="text-sm font-bold text-stone-700">
                まだ保存したお店がありません
              </p>
              <p className="mt-1 text-xs text-stone-500">
                気になるお店のカード右上にある「♡」をタップすると、ここにメモ付きで保存できます。
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {favorites.map((fav) => {
                const price = formatPriceLevel(fav.priceLevel);
                const tabelogUrl = buildTabelogSearchUrl(fav.name, fav.address);
                return (
                  <li
                    key={fav.id}
                    className="rounded-2xl border border-stone-200 bg-white p-3 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-base font-black text-brand-600 tabular-nums">
                            {fav.gourmetIndex.toFixed(2)}
                          </span>
                          {fav.rating !== null && (
                            <span className="text-[11px] font-bold text-stone-600 tabular-nums">
                              ★{fav.rating.toFixed(1)} ({fav.userRatingCount}件)
                            </span>
                          )}
                          {fav.primaryTypeDisplayName && (
                            <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-800">
                              {fav.primaryTypeDisplayName}
                            </span>
                          )}
                          {price && (
                            <span className="text-[11px] font-bold text-stone-500">
                              {price}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 text-sm font-extrabold text-stone-900">
                          {fav.name}
                        </h3>
                        {fav.address && (
                          <p className="mt-0.5 truncate text-[11px] text-stone-500">
                            {fav.address}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemove(fav.id)}
                        aria-label={`${fav.name}を行きたいリストから削除`}
                        className="rounded-lg p-1.5 text-stone-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {/* 一言メモ入力 */}
                    <div className="mt-2">
                      <input
                        type="text"
                        value={fav.memo}
                        onChange={(e) => onUpdateMemo(fav.id, e.target.value)}
                        placeholder="メモを残す（例: 塩ラーメン絶品・ランチ予約推奨）"
                        maxLength={120}
                        className="h-8 w-full rounded-lg border border-stone-200 bg-stone-50 px-2.5 text-xs text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-brand-400 focus:bg-white"
                      />
                    </div>

                    {/* 導線 */}
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      <a
                        href={fav.googleMapsUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-brand-600 px-2.5 text-xs font-bold text-white transition hover:bg-brand-700"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span>Googleマップ</span>
                        <ExternalLink className="h-3 w-3 opacity-80" />
                      </a>
                      <a
                        href={tabelogUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-2.5 text-xs font-bold text-stone-700 transition hover:bg-stone-100"
                      >
                        <Search className="h-3.5 w-3.5 text-brand-600" />
                        <span>食べログ査定</span>
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
