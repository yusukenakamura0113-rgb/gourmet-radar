"use client";

import { SCENE_CONFIGS, SCENE_OPTIONS } from "@/lib/ranking";
import type { SceneMode } from "@/lib/types";

interface SceneSelectorProps {
  scene: SceneMode;
  disabled?: boolean;
  onSelectScene: (scene: SceneMode) => void;
}

export function SceneSelector({
  scene,
  disabled = false,
  onSelectScene,
}: SceneSelectorProps) {
  const activeConfig = SCENE_CONFIGS[scene];

  return (
    <section
      aria-label="シーン切替"
      className="border-b border-stone-200/80 bg-gradient-to-b from-brand-50/70 to-white"
    >
      <div className="mx-auto max-w-lg px-3.5 py-2.5">
        <div
          className="grid grid-cols-4 gap-1.5"
          role="tablist"
          aria-label="利用シーン"
        >
          {SCENE_OPTIONS.map((opt) => {
            const active = opt.mode === scene;
            return (
              <button
                key={opt.mode}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={disabled}
                onClick={() => onSelectScene(opt.mode)}
                className={`flex h-10 flex-col items-center justify-center rounded-xl border text-[11px] font-extrabold leading-tight transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 ${
                  active
                    ? "border-brand-600 bg-brand-600 text-white shadow-sm"
                    : "border-stone-200 bg-white text-stone-700 hover:border-brand-300 hover:bg-brand-50/50"
                }`}
              >
                <span className="flex items-center gap-0.5">
                  <span aria-hidden="true">{opt.emoji}</span>
                  <span>{opt.label}</span>
                </span>
              </button>
            );
          })}
        </div>

        <p className="mt-1.5 truncate text-[11px] font-medium text-stone-500">
          <span className="font-bold text-brand-700">
            {activeConfig.label}モード:
          </span>{" "}
          {activeConfig.description}
        </p>
      </div>
    </section>
  );
}
