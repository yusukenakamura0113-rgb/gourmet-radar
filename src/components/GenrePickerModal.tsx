"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LayoutGrid, Search, X } from "lucide-react";
import {
  GENRE_CATEGORIES,
  GENRE_OPTIONS,
  type GenreKey,
  type GenreOption,
} from "@/lib/types";

interface GenrePickerModalProps {
  isOpen: boolean;
  selectedGenre: GenreKey;
  onClose: () => void;
  onSelectGenre: (genre: GenreKey) => void;
}

function toHiragana(input: string): string {
  return input.replace(/[\u30a1-\u30f6]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

export function GenrePickerModal({
  isOpen,
  selectedGenre,
  onClose,
  onSelectGenre,
}: GenrePickerModalProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const normalizedQuery = useMemo(
    () => toHiragana(query.trim().toLowerCase()),
    [query]
  );

  const filteredGenres = useMemo(() => {
    if (!normalizedQuery) return GENRE_OPTIONS;
    return GENRE_OPTIONS.filter((g) => {
      const target = toHiragana(`${g.label} ${g.keywords}`.toLowerCase());
      return target.includes(normalizedQuery);
    });
  }, [normalizedQuery]);

  if (!isOpen) return null;

  const handlePick = (key: GenreKey) => {
    onSelectGenre(key);
    onClose();
  };

  const renderGenreButton = (item: GenreOption) => {
    const active = selectedGenre === item.key;
    return (
      <button
        key={item.key}
        type="button"
        onClick={() => handlePick(item.key)}
        className={`flex h-11 items-center gap-1.5 rounded-xl border px-2.5 text-left text-xs font-bold transition active:scale-[0.97] ${
          active
            ? "border-brand-500 bg-brand-600 text-white shadow-sm"
            : "border-stone-200 bg-white text-stone-800 hover:border-stone-300 hover:bg-stone-50"
        }`}
      >
        <span className="shrink-0 text-sm" aria-hidden="true">
          {item.emoji}
        </span>
        <span className="truncate">{item.label}</span>
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="全ジャンルから選択"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:h-[78dvh] sm:rounded-3xl">
        {/* ヘッダー */}
        <div className="shrink-0 border-b border-stone-200 px-4 pb-3 pt-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <LayoutGrid className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-stone-900">
                  ジャンルを選択
                </h2>
                <p className="text-[11px] font-medium text-stone-500">
                  全 {GENRE_OPTIONS.length} ジャンルから絞り込めます
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="ジャンル選択を閉じる"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-stone-100 text-stone-600 transition hover:bg-stone-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* キーワード絞り込み */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ジャンルを検索（例: 焼鳥、パスタ、餃子、パン、カレー）"
              className="h-10 w-full rounded-xl border border-stone-300 bg-stone-50 pl-9 pr-9 text-xs font-medium text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-100"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="ジャンル検索をクリア"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-stone-400 hover:bg-stone-200 hover:text-stone-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* ジャンル一覧 */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3.5">
          {normalizedQuery ? (
            filteredGenres.length > 0 ? (
              <div className="grid grid-cols-2 gap-2">
                {filteredGenres.map(renderGenreButton)}
              </div>
            ) : (
              <div className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-8 text-center">
                <p className="text-xs font-bold text-stone-700">
                  一致するジャンルがありません
                </p>
                <p className="mt-1 text-[11px] text-stone-500">
                  別のキーワード（例: 肉、麺、カフェ、魚、スイーツ）でお試しください。
                </p>
              </div>
            )
          ) : (
            <>
              {/* すべて */}
              <div>
                {renderGenreButton(GENRE_OPTIONS[0])}
              </div>

              {/* カテゴリ別 */}
              {GENRE_CATEGORIES.map((category) => {
                const items = GENRE_OPTIONS.filter(
                  (g) => g.category === category.key
                );
                return (
                  <div key={category.key}>
                    <h3 className="mb-2 text-xs font-extrabold text-stone-500">
                      {category.label}
                    </h3>
                    <div className="grid grid-cols-2 gap-1.5">
                      {items.map(renderGenreButton)}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
