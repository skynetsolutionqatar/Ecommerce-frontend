"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Map, Marker } from "leaflet";
import { Search } from "lucide-react";
import { searchAreas } from "@/lib/api/location.api";
import { STORE_MAP_TILE } from "@/lib/store/map-basemap";
import { MAP_DEFAULT_CENTER, DISTRICT_MAP_CENTERS } from "@/types/location.types";
import type { ApiAreaSearchResult } from "@/types/location.types";
import "leaflet/dist/leaflet.css";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIconRetina from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

/** Image imports are a URL string or a `{ src }` object depending on the bundler. */
const assetUrl = (asset: string | { src: string }) =>
  typeof asset === "string" ? asset : asset.src;

export interface StoreMapOrigin {
  lat: number;
  lng: number;
  maxRadiusKm: number;
  label?: string;
}

interface DeliveryMapPickerProps {
  lat: number | null;
  lng: number | null;
  countryId?: string;
  districtId?: string;
  districtName?: string;
  storeOrigin?: StoreMapOrigin;
  onPick: (lat: number, lng: number) => void;
}

export default function DeliveryMapPicker({
  lat,
  lng,
  countryId,
  districtId,
  districtName,
  storeOrigin,
  onPick,
}: DeliveryMapPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const onPickRef = useRef(onPick);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const mapReadyRef = useRef(false);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const pendingPosRef = useRef<{ lat: number; lng: number; zoom: number } | null>(null);
  const skipSearchAfterSelectRef = useRef(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ApiAreaSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [openResults, setOpenResults] = useState(false);

  onPickRef.current = onPick;
  const positionRef = useRef({ lat, lng });

  // Parents build `storeOrigin` inline, so depend on its values: depending on the object
  // would rebuild the map (dropping the pin and zoom) on every parent render.
  const originLat = storeOrigin?.lat;
  const originLng = storeOrigin?.lng;
  const originRadiusKm = storeOrigin?.maxRadiusKm;
  const originLabel = storeOrigin?.label;

  const canSearch = !!(districtId || countryId);

  const syncPosition = useCallback((pickedLat: number, pickedLng: number, zoom = 15) => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || !mapReadyRef.current) {
      pendingPosRef.current = { lat: pickedLat, lng: pickedLng, zoom };
      return;
    }

    pendingPosRef.current = null;
    const pos: [number, number] = [pickedLat, pickedLng];

    try {
      if (markerRef.current) {
        markerRef.current.setLatLng(pos);
      } else {
        // Leaflet guesses its icon path from the CSS, which the bundler breaks.
        const icon = L.icon({
          iconUrl: assetUrl(markerIcon),
          iconRetinaUrl: assetUrl(markerIconRetina),
          shadowUrl: assetUrl(markerShadow),
          iconSize: [25, 41],
          iconAnchor: [12, 41],
        });
        markerRef.current = L.marker(pos, { icon }).addTo(map);
      }
      // Move to the pick without zooming out from where the shopper already is.
      map.setView(pos, Math.max(map.getZoom(), zoom), { animate: false });
    } catch {
      pendingPosRef.current = { lat: pickedLat, lng: pickedLng, zoom };
    }
  }, []);

  const flushPendingPosition = useCallback(() => {
    const pending = pendingPosRef.current;
    if (pending) syncPosition(pending.lat, pending.lng, pending.zoom);
  }, [syncPosition]);

  useEffect(() => {
    let cancelled = false;
    mapReadyRef.current = false;
    pendingPosRef.current = null;

    void import("leaflet").then((leaflet) => {
      if (cancelled || !containerRef.current) return;

      leafletRef.current = leaflet;

      if (mapRef.current) {
        markerRef.current?.remove();
        markerRef.current = null;
        mapRef.current.remove();
        mapRef.current = null;
      }

      const origin =
        originLat != null && originLng != null && originRadiusKm != null
          ? { lat: originLat, lng: originLng, maxRadiusKm: originRadiusKm, label: originLabel }
          : null;
      const center =
        origin != null
          ? { lat: origin.lat, lng: origin.lng, zoom: 11 }
          : districtId && DISTRICT_MAP_CENTERS[districtId]
            ? DISTRICT_MAP_CENTERS[districtId]
            : { ...MAP_DEFAULT_CENTER, zoom: 11 };
      const map = leaflet.map(containerRef.current, {
        preferCanvas: true,
        zoomControl: false,
      }).setView([center.lat, center.lng], center.zoom);

      leaflet.control.zoom({ position: "bottomright" }).addTo(map);

      leaflet
        .tileLayer(STORE_MAP_TILE.url, {
          attribution: STORE_MAP_TILE.attribution,
          maxZoom: STORE_MAP_TILE.maxZoom,
        })
        .addTo(map);

      if (origin) {
        leaflet
          .circle([origin.lat, origin.lng], {
            radius: origin.maxRadiusKm * 1000,
            color: "#0a255dff",
            fillColor: "#0a255dff",
            fillOpacity: 0.07,
            weight: 2,
          })
          .addTo(map);
        leaflet
          .circleMarker([origin.lat, origin.lng], {
            radius: 7,
            color: "#ffffff",
            weight: 2,
            fillColor: "#0a255dff",
            fillOpacity: 1,
          })
          .addTo(map)
          .bindTooltip(origin.label ?? "Store", { direction: "top" });
      }

      map.on("click", (e) => {
        const { lat: pickedLat, lng: pickedLng } = e.latlng;
        syncPosition(pickedLat, pickedLng, 15);
        onPickRef.current(pickedLat, pickedLng);
      });

      mapRef.current = map;

      map.whenReady(() => {
        if (cancelled || mapRef.current !== map) return;
        requestAnimationFrame(() => {
          if (cancelled || mapRef.current !== map) return;
          map.invalidateSize();
          mapReadyRef.current = true;
          // A rebuilt map has no marker yet: put the current pick back.
          const current = positionRef.current;
          if (!pendingPosRef.current && current.lat != null && current.lng != null) {
            syncPosition(current.lat, current.lng, 14);
          }
          flushPendingPosition();
        });
      });
    });

    return () => {
      cancelled = true;
      mapReadyRef.current = false;
      pendingPosRef.current = null;
      leafletRef.current = null;
      markerRef.current?.remove();
      markerRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [
    districtId,
    originLat,
    originLng,
    originRadiusKm,
    originLabel,
    flushPendingPosition,
    syncPosition,
  ]);

  useEffect(() => {
    positionRef.current = { lat, lng };
    if (lat == null || lng == null) return;
    syncPosition(lat, lng, 14);
  }, [lat, lng, syncPosition]);

  useEffect(() => {
    if (skipSearchAfterSelectRef.current) {
      skipSearchAfterSelectRef.current = false;
      return;
    }

    const term = query.trim();
    if (!canSearch || term.length < 1) {
      setResults([]);
      setSearching(false);
      return;
    }

    setSearching(true);
    const timer = window.setTimeout(() => {
      void searchAreas({
        ...(countryId ? { countryId } : districtId ? { districtId } : {}),
        q: term,
      })
        .then((areas) => {
          setResults(areas);
          if (areas.length > 0) setOpenResults(true);
        })
        .catch(() => setResults([]))
        .finally(() => setSearching(false));
    }, 300);

    return () => window.clearTimeout(timer);
  }, [canSearch, countryId, districtId, query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setOpenResults(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectResult = (area: ApiAreaSearchResult) => {
    skipSearchAfterSelectRef.current = true;
    setResults([]);
    setSearching(false);
    setOpenResults(false);
    setQuery(area.districtName ? `${area.name}, ${area.districtName}` : area.name);
    syncPosition(area.lat, area.lng, 15);
    onPick(area.lat, area.lng);
  };

  // Not a <form>: the picker sits inside the address form, and forms cannot nest.
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    // Only accept an explicit single strong match — never auto-pick a vague first hit
    if (results.length === 1) handleSelectResult(results[0]);
  };

  return (
    <div className="flex flex-col gap-2">
      {canSearch ? (
        <div ref={searchWrapRef} className="relative">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpenResults(true);
              }}
              onFocus={() => results.length > 0 && setOpenResults(true)}
              onKeyDown={handleSearchKeyDown}
              placeholder={
                districtName
                  ? `Search area in ${districtName}...`
                  : "Search deliverable area..."
              }
              className="w-full rounded-xl border border-border bg-white py-2.5 pl-9 pr-3 text-sm text-primary outline-none focus:border-accent"
            />
          </div>
          {openResults && query.trim().length >= 2 && (searching || results.length > 0) ? (
            <div className="absolute z-[1100] mt-1 max-h-44 w-full overflow-y-auto rounded-xl border border-border bg-white shadow-lg">
              {searching ? (
                <p className="px-3 py-2.5 text-sm text-muted">Searching...</p>
              ) : (
                results.map((area) => (
                  <button
                    key={area._id}
                    type="button"
                    onClick={() => handleSelectResult(area)}
                    className="flex w-full px-3 py-2.5 text-left text-sm text-primary hover:bg-gray-50"
                  >
                    {area.districtName ? `${area.name}, ${area.districtName}` : area.name}
                  </button>
                ))
              )}
            </div>
          ) : null}
        </div>
      ) : null}

      <div
        ref={containerRef}
        className="h-64 w-full overflow-hidden rounded-xl border border-border sm:h-72"
      />
    </div>
  );
}
