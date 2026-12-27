"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  ExternalLink,
  Footprints,
  Heart,
  MapPin,
  Search,
  Share2,
} from "lucide-react";
import {
  buildTabelogSearchUrl,
  formatDistance,
  formatPriceLevel,
} from "@/lib/ranking";
import type { Coordinates, RankedPlace } from "@/lib/types";

interface MapViewProps {
  origin: Coordinates;
  areaLabel: string;
  radius: number;
  places: RankedPlace[];
  favoriteIds: Set<string>;
  onToggleFavorite: (place: RankedPlace) => void;
  onShare: (place: RankedPlace) => void;
}

function createRankDivIcon(rank: number, isSelected: boolean): L.DivIcon {
  const bg =
    rank === 1
      ? "#f59e0b"
      : rank === 2
        ? "#64748b"
        : rank === 3
          ? "#b45309"
          : "#d45d03";
  const size = isSelected ? 34 : 28;
  const ring = isSelected
    ? "box-shadow:0 0 0 3px #1c1917,0 4px 10px rgba(0,0,0,0.35);"
    : "box-shadow:0 2px 6px rgba(0,0,0,0.3);";

  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};color:#fff;font-weight:800;font-size:${isSelected ? 13 : 11}px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;${ring}">${rank}</div>`,
  });
}

function createOriginDivIcon(): L.DivIcon {
  return L.divIcon({
    className: "",
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    html: `<div style="width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 4px rgba(37,99,235,0.28);"></div>`,
  });
}

export function MapView({
  origin,
  areaLabel,
  radius,
  places,
  favoriteIds,
  onToggleFavorite,
  onShare,
}: MapViewProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(
    places[0]?.id ?? null
  );

  // 絞り込み変更時に選択中IDが一覧から消えたら1位へフォールバック
  useEffect(() => {
    if (!places.length) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !places.some((p) => p.id === selectedId)) {
      setSelectedId(places[0].id);
    }
  }, [places, selectedId]);

  const selectedIndex = useMemo(
    () => places.findIndex((p) => p.id === selectedId),
    [places, selectedId]
  );
  const selectedPlace = selectedIndex >= 0 ? places[selectedIndex] : null;

  // Leaflet マップ初期化
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [origin.lat, origin.lng],
      zoom: 15,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 座標・店舗ピン・半径サークルの描画更新
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // 検索範囲サークル
    L.circle([origin.lat, origin.lng], {
      radius,
      color: "#d45d03",
      weight: 1.5,
      opacity: 0.55,
      fillColor: "#f59e0b",
      fillOpacity: 0.07,
      dashArray: "5 5",
    }).addTo(group);

    // 中心（現在地／選択駅）ピン
    L.marker([origin.lat, origin.lng], {
      icon: createOriginDivIcon(),
      zIndexOffset: 500,
    })
      .bindTooltip(areaLabel, { direction: "top", offset: [0, -10] })
      .addTo(group);

    const bounds = L.latLngBounds([[origin.lat, origin.lng]]);

    places.forEach((place, idx) => {
      const rank = idx + 1;
      const isSelected = place.id === selectedId;
      const marker = L.marker([place.location.lat, place.location.lng], {
        icon: createRankDivIcon(rank, isSelected),
        zIndexOffset: isSelected ? 1000 : 100 - idx,
      });

      marker.on("click", () => {
        setSelectedId(place.id);
      });
      marker.addTo(group);
      bounds.extend([place.location.lat, place.location.lng]);
    });

    if (places.length > 0) {
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 16 });
    } else {
      map.setView([origin.lat, origin.lng], 15);
    }
  }, [origin, areaLabel, radius, places, selectedId]);

  return (
    <div className="space-y-3">
      {/* OpenStreetMap 本体（無料タイル・Google Maps JS API 課金ゼロ） */}
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div
          ref={mapContainerRef}
          className="h-[340px] w-full sm:h-[400px]"
          aria-label="周辺飲食店の地図"
        />
        <div className="flex items-center justify-between border-t border-stone-100 bg-stone-50 px-3 py-1.5 text-[10px] text-stone-500">
          <span>番号ピンをタップして店舗を確認（青丸＝{areaLabel}）</span>
          <span>OpenStreetMap（無料地図）</span>
        </div>
      </div>

      {/* 選択中店舗のプレビューカード */}
      {selectedPlace && (
        <div className="rounded-2xl border border-brand-300 bg-white p-3.5 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-lg bg-brand-600 px-2 py-0.5 text-xs font-extrabold text-white tabular-nums">
                  {selectedIndex + 1}位
                </span>
                <span className="text-lg font-black text-red-600 tabular-nums">
                  {selectedPlace.gourmetIndex.toFixed(2)}
                </span>
                {selectedPlace.rating !== null && (
                  <span className="text-xs font-bold text-stone-600 tabular-nums">
                    ★{selectedPlace.rating.toFixed(1)} (
                    {selectedPlace.userRatingCount}件)
                  </span>
                )}
                {formatPriceLevel(selectedPlace.priceLevel) && (
                  <span className="rounded border border-stone-200 px-1.5 py-0.5 text-[10px] font-bold text-stone-700">
                    {formatPriceLevel(selectedPlace.priceLevel)}
                  </span>
                )}
              </div>

              <h3 className="mt-1 text-base font-extrabold text-stone-900">
                {selectedPlace.name}
              </h3>

              <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-stone-600 tabular-nums">
                <Footprints className="h-3.5 w-3.5 text-brand-600" />
                {formatDistance(selectedPlace.distanceMeters)}（徒歩
                {selectedPlace.walkingMinutes}分
                {selectedPlace.compassDirection
                  ? `・${selectedPlace.compassDirection}`
                  : ""}
                ）
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => onToggleFavorite(selectedPlace)}
                aria-label="行きたいリストに保存"
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition active:scale-95 ${
                  favoriteIds.has(selectedPlace.id)
                    ? "border-rose-200 bg-rose-50 text-rose-500"
                    : "border-stone-200 bg-stone-50 text-stone-500 hover:bg-stone-100"
                }`}
              >
                <Heart
                  className="h-4 w-4"
                  fill={
                    favoriteIds.has(selectedPlace.id) ? "currentColor" : "none"
                  }
                />
              </button>
              <button
                type="button"
                onClick={() => onShare(selectedPlace)}
                aria-label="店舗を共有"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-stone-50 text-stone-600 transition hover:bg-stone-100 active:scale-95"
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-2 flex items-start gap-2 rounded-xl bg-brand-50/70 px-2.5 py-1.5">
            <span className="mt-0.5 inline-flex h-5 shrink-0 items-center rounded-full bg-brand-600 px-1.5 text-[10px] font-extrabold text-white">
              こはる
            </span>
            <p className="text-xs font-medium text-stone-800">
              {selectedPlace.koharuComment}
            </p>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            <a
              href={selectedPlace.googleMapsUri}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-brand-600 px-2.5 text-xs font-bold text-white transition hover:bg-brand-700"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>Googleマップ</span>
              <ExternalLink className="h-3 w-3 opacity-80" />
            </a>
            <a
              href={buildTabelogSearchUrl(
                selectedPlace.name,
                selectedPlace.address
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-brand-200 bg-brand-50 px-2.5 text-xs font-bold text-brand-900 transition hover:bg-brand-100"
            >
              <Search className="h-3.5 w-3.5 text-brand-600" />
              <span>食べログ査定</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
