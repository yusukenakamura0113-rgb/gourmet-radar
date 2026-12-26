"use client";

import { useEffect, useRef, useState } from "react";
import {
  Clock,
  Loader2,
  MapPin,
  Search,
  TrainFront,
  X,
} from "lucide-react";
import {
  loadRecentStations,
  POPULAR_STATIONS,
  PREFECTURES,
  saveRecentStation,
  type StationRecord,
  type StationSearchResult,
} from "@/lib/station-types";
import type { PresetArea } from "@/lib/types";

interface StationPickerModalProps {
  isOpen: boolean;
  currentAreaLabel: string;
  isUsingGps: boolean;
  onClose: () => void;
  onSelectArea: (area: PresetArea) => void;
}

export function StationPickerModal({
  isOpen,
  currentAreaLabel,
  isUsingGps,
  onClose,
  onSelectArea,
}: StationPickerModalProps) {
  const [query, setQuery] = useState("");
  const [prefCode, setPrefCode] = useState<string>("");
  const [results, setResults] = useState<StationRecord[]>([]);
  const [matchedCount, setMatchedCount] = useState<number>(0);
  const [totalStations, setTotalStations] = useState<number>(9026);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [recentStations, setRecentStations] = useState<PresetArea[]>([]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const isFiltering = query.trim().length > 0 || prefCode !== "";

  useEffect(() => {
    if (!isOpen) return;
    setRecentStations(loadRecentStations());
    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 80);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    if (!isFiltering) {
      abortRef.current?.abort();
      setResults([]);
      setMatchedCount(0);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const params = new URLSearchParams({ limit: "60" });
        if (query.trim()) params.set("q", query.trim());
        if (prefCode) params.set("pref", prefCode);

        const res = await fetch(`/api/stations?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("駅検索に失敗しました");
        const data = (await res.json()) as StationSearchResult;
        setResults(data.stations);
        setMatchedCount(data.matchedCount);
        setTotalStations(data.totalStations);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setResults([]);
        setMatchedCount(0);
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [isOpen, isFiltering, query, prefCode]);

  if (!isOpen) return null;

  const handlePick = (area: PresetArea) => {
    const updated = saveRecentStation(area);
    setRecentStations(updated);
    onSelectArea(area);
    onClose();
  };

  const handlePickStation = (st: StationRecord) => {
    handlePick({
      id: st.id,
      label: st.label,
      sublabel: `${st.prefecture}・${st.lines}`,
      coords: st.coords,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="全国の駅から選択"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:h-[80dvh] sm:rounded-3xl">
        {/* ヘッダー */}
        <div className="shrink-0 border-b border-stone-200 px-4 pb-3 pt-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <TrainFront className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-stone-900">
                  駅からエリアを選択
                </h2>
                <p className="text-[11px] font-medium text-stone-500">
                  全国 {totalStations.toLocaleString("ja-JP")} 駅（JR・私鉄・地下鉄・モノレール等）
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="駅選択を閉じる"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-stone-100 text-stone-600 transition hover:bg-stone-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 駅名・路線名検索ボックス */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="駅名・路線名で検索（例: 吉祥寺、中目黒、難波、山手線）"
              className="h-11 w-full rounded-xl border border-stone-300 bg-stone-50 pl-9 pr-9 text-sm font-medium text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-100"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="検索文字をクリア"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-stone-400 hover:bg-stone-200 hover:text-stone-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* 都道府県フィルタ */}
          <div className="mt-2 flex items-center gap-2">
            <select
              aria-label="都道府県で絞り込み"
              value={prefCode}
              onChange={(e) => setPrefCode(e.target.value)}
              className="h-9 flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs font-bold text-stone-700 outline-none transition focus:border-brand-500 focus:bg-white"
            >
              <option value="">全国すべての都道府県（47都道府県）</option>
              {PREFECTURES.map((pref) => (
                <option key={pref.code} value={String(pref.code)}>
                  {pref.name}
                </option>
              ))}
            </select>

            {isFiltering && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setPrefCode("");
                }}
                className="h-9 shrink-0 rounded-xl border border-stone-200 px-3 text-xs font-bold text-stone-600 hover:bg-stone-100"
              >
                クリア
              </button>
            )}
          </div>
        </div>

        {/* コンテンツ一覧 */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {!isFiltering ? (
            <div className="space-y-4">
              {/* 最近選んだ駅 */}
              {recentStations.length > 0 && (
                <div>
                  <h3 className="mb-2 flex items-center gap-1 text-xs font-bold text-stone-500">
                    <Clock className="h-3.5 w-3.5" />
                    最近選んだ駅
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {recentStations.map((area) => {
                      const active = !isUsingGps && currentAreaLabel === area.label;
                      return (
                        <button
                          key={area.id + area.label}
                          type="button"
                          onClick={() => handlePick(area)}
                          className={`inline-flex h-9 items-center gap-1 rounded-full border px-3 text-xs font-bold transition active:scale-95 ${
                            active
                              ? "border-brand-500 bg-brand-50 text-brand-800"
                              : "border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100"
                          }`}
                        >
                          <MapPin className="h-3 w-3 text-brand-600" />
                          <span>{area.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 全国主要エリア */}
              <div>
                <h3 className="mb-2 text-xs font-bold text-stone-500">
                  主要駅（ワンタップ）
                </h3>
                <div className="grid grid-cols-2 gap-1.5">
                  {POPULAR_STATIONS.map((area) => {
                    const active = !isUsingGps && currentAreaLabel === area.label;
                    return (
                      <button
                        key={area.id}
                        type="button"
                        onClick={() => handlePick(area)}
                        className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition active:scale-[0.98] ${
                          active
                            ? "border-brand-500 bg-brand-50 text-brand-900"
                            : "border-stone-200 bg-white text-stone-800 hover:border-stone-300 hover:bg-stone-50"
                        }`}
                      >
                        <span className="text-xs font-extrabold">
                          {area.label}
                        </span>
                        <span className="mt-0.5 line-clamp-1 text-[10px] text-stone-500">
                          {area.sublabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="rounded-xl bg-stone-50 px-3 py-2.5 text-[11px] leading-relaxed text-stone-500">
                上の検索窓に駅名（例：<strong>自由が丘</strong>、<strong>下北沢</strong>、<strong>三ノ宮</strong>、<strong>天神</strong>）や路線名（例：<strong>東横線</strong>、<strong>御堂筋線</strong>）を入れるか、都道府県プルダウンから全国の全駅を選べます。
              </p>
            </div>
          ) : (
            <div>
              {/* 検索結果ヘッダー */}
              <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-stone-500">
                {isSearching ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-600" />
                    全国の駅を検索中...
                  </span>
                ) : (
                  <span className="tabular-nums">
                    {matchedCount.toLocaleString("ja-JP")} 件ヒット
                    {matchedCount > results.length &&
                      `（主要駅順に上位 ${results.length} 件を表示・文字を追加するとさらに絞れます）`}
                  </span>
                )}
              </div>

              {!isSearching && results.length === 0 && (
                <div className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-8 text-center">
                  <p className="text-xs font-bold text-stone-700">
                    一致する駅が見つかりませんでした
                  </p>
                  <p className="mt-1 text-[11px] text-stone-500">
                    漢字・ひらがな・カタカナを変えてみるか、都道府県フィルタを「全国」にしてお試しください。
                  </p>
                </div>
              )}

              {results.length > 0 && (
                <ul className="divide-y divide-stone-100">
                  {results.map((st) => {
                    const active = !isUsingGps && currentAreaLabel === st.label;
                    return (
                      <li key={st.id}>
                        <button
                          type="button"
                          onClick={() => handlePickStation(st)}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-3 text-left transition active:scale-[0.99] ${
                            active
                              ? "bg-brand-50 text-brand-900"
                              : "hover:bg-stone-50"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-extrabold text-stone-900">
                                {st.label}
                              </span>
                              <span className="shrink-0 rounded-md bg-stone-100 px-1.5 py-0.5 text-[10px] font-bold text-stone-600">
                                {st.prefecture}
                              </span>
                            </div>
                            {st.lines && (
                              <p className="mt-0.5 truncate text-[11px] text-stone-500">
                                {st.lines}
                              </p>
                            )}
                          </div>

                          <MapPin className="h-4 w-4 shrink-0 text-brand-500" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* フッター出典 */}
        <div className="shrink-0 border-t border-stone-100 bg-stone-50/80 px-4 py-2 text-center text-[10px] text-stone-400">
          駅データ出典: 国土交通省 国土数値情報（鉄道データ）
        </div>
      </div>
    </div>
  );
}
