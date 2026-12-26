"use client";

import { useState } from "react";
import {
  ChevronDown,
  Compass,
  Loader2,
  MapPin,
  Navigation,
  X,
} from "lucide-react";
import { PRESET_AREAS, type PresetArea } from "@/lib/types";

interface HeaderProps {
  areaLabel: string;
  isUsingGps: boolean;
  isLocating: boolean;
  mode: "live" | "mock" | null;
  onRequestLocation: () => void;
  onSelectPresetArea: (area: PresetArea) => void;
}

export function Header({
  areaLabel,
  isUsingGps,
  isLocating,
  mode,
  onRequestLocation,
  onSelectPresetArea,
}: HeaderProps) {
  const [areaMenuOpen, setAreaMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-lg px-3.5 py-2.5">
        <div className="flex items-center justify-between gap-2">
          {/* ブランドロゴ */}
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-sm">
              <Compass className="h-4 w-4" strokeWidth={2.4} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-base font-extrabold tracking-tight text-stone-900">
                  GourmetRadar
                </h1>
                {mode === "mock" && (
                  <span className="shrink-0 rounded-full border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold leading-none text-amber-800">
                    MOCK
                  </span>
                )}
              </div>
              <p className="truncate text-[10px] font-medium text-stone-500">
                ベイズ平均・信頼度グルメ検索
              </p>
            </div>
          </div>

          {/* 現在地取得 & 手動エリア切替 */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setAreaMenuOpen(false);
                onRequestLocation();
              }}
              disabled={isLocating}
              aria-label="現在地を取得"
              className={`inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-bold transition active:scale-95 ${
                isUsingGps
                  ? "bg-brand-600 text-white shadow-sm"
                  : "border border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100"
              } disabled:opacity-60`}
            >
              {isLocating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Navigation className="h-3.5 w-3.5" />
              )}
              <span>現在地</span>
            </button>

            <button
              type="button"
              onClick={() => setAreaMenuOpen((prev) => !prev)}
              aria-expanded={areaMenuOpen}
              aria-label="エリアを手動切替"
              className="inline-flex h-9 max-w-[126px] items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 active:scale-95"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" />
              <span className="truncate">{areaLabel}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-stone-400 transition-transform ${
                  areaMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>
        </div>

        {/* 手動エリア切替パネル */}
        {areaMenuOpen && (
          <div className="mt-2.5 rounded-2xl border border-stone-200 bg-stone-50/90 p-3 shadow-sm">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-stone-700">
                エリアを手動で選択（GPS不可時のフォールバック）
              </span>
              <button
                type="button"
                onClick={() => setAreaMenuOpen(false)}
                aria-label="エリア選択を閉じる"
                className="rounded-full p-1 text-stone-400 hover:bg-stone-200/70 hover:text-stone-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {PRESET_AREAS.map((area) => {
                const selected = !isUsingGps && areaLabel === area.label;
                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => {
                      onSelectPresetArea(area);
                      setAreaMenuOpen(false);
                    }}
                    className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition active:scale-[0.98] ${
                      selected
                        ? "border-brand-500 bg-brand-50 text-brand-900"
                        : "border-stone-200 bg-white text-stone-800 hover:border-stone-300"
                    }`}
                  >
                    <span className="text-xs font-bold">{area.label}</span>
                    <span className="text-[10px] text-stone-500">
                      {area.sublabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
