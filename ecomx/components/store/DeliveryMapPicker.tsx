"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Map as MapboxMap, Marker } from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Colors } from "@/lib/theme";
import { getMapboxToken, MAPBOX_STYLES, type MapStyleKey } from "@/lib/store/mapbox-config";
import { circlePolygon } from "@/lib/store/mapbox-geo";
import { DISTRICT_MAP_CENTERS, MAP_DEFAULT_CENTER } from "@/types/location.types";

export interface StoreMapOrigin {
  lat: number;
  lng: number;
  maxRadiusKm: number;
  label?: string;
}

interface DeliveryMapPickerProps {
  lat: number | null;
  lng: number | null;
  districtId?: string;
  storeOrigin?: StoreMapOrigin;
  onPick: (lat: number, lng: number) => void;
}

type MapboxModule = typeof import("mapbox-gl").default;

const MAP_UNAVAILABLE = "Map is unavailable right now. Use your location instead.";
const RADIUS_SOURCE = "store-radius";
const RADIUS_FILL = "store-radius-fill";
const RADIUS_LINE = "store-radius-line";
/** Brand colour without the alpha byte: map paint properties expect #rrggbb. */
const BRAND = Colors.base_color.slice(0, 7);
const PIN_ZOOM = 14;

function startView(origin: StoreMapOrigin | null, districtId?: string) {
  if (origin) return { lat: origin.lat, lng: origin.lng, zoom: 11 };
  if (districtId && DISTRICT_MAP_CENTERS[districtId]) return DISTRICT_MAP_CENTERS[districtId];
  return { ...MAP_DEFAULT_CENTER, zoom: 11 };
}

export default function DeliveryMapPicker({
  lat,
  lng,
  districtId,
  storeOrigin,
  onPick,
}: DeliveryMapPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapboxMap | null>(null);
  const libRef = useRef<MapboxModule | null>(null);
  const pinRef = useRef<Marker | null>(null);
  const storeMarkerRef = useRef<Marker | null>(null);
  const justDraggedRef = useRef(false);
  // isStyleLoaded() is also false while tiles load, so track the style itself.
  const styleReadyRef = useRef(false);
  // Parents build `storeOrigin` inline, so track its values, not the object.
  const originLat = storeOrigin?.lat;
  const originLng = storeOrigin?.lng;
  const originRadiusKm = storeOrigin?.maxRadiusKm;
  const originLabel = storeOrigin?.label;
  const origin: StoreMapOrigin | null =
    originLat != null && originLng != null && originRadiusKm != null
      ? { lat: originLat, lng: originLng, maxRadiusKm: originRadiusKm, label: originLabel }
      : null;

  // Map event handlers outlive renders, so they read the latest props through refs.
  const onPickRef = useRef(onPick);
  const originRef = useRef(origin);
  const positionRef = useRef({ lat, lng });
  const districtIdRef = useRef(districtId);
  useLayoutEffect(() => {
    onPickRef.current = onPick;
    originRef.current = origin;
    positionRef.current = { lat, lng };
    districtIdRef.current = districtId;
  });

  const [styleKey, setStyleKey] = useState<MapStyleKey>("street");
  const [failed, setFailed] = useState(() => getMapboxToken() === null);

  /** Circle + store marker; re-run after every style load because setStyle drops custom layers. */
  const syncStoreLayers = (map: MapboxMap) => {
    const mapboxgl = libRef.current;
    const current = originRef.current;

    if (!current) {
      if (map.getLayer(RADIUS_FILL)) map.removeLayer(RADIUS_FILL);
      if (map.getLayer(RADIUS_LINE)) map.removeLayer(RADIUS_LINE);
      if (map.getSource(RADIUS_SOURCE)) map.removeSource(RADIUS_SOURCE);
      storeMarkerRef.current?.remove();
      storeMarkerRef.current = null;
      return;
    }

    const data = circlePolygon(current, current.maxRadiusKm);
    const source = map.getSource(RADIUS_SOURCE);
    if (source && source.type === "geojson") {
      source.setData(data);
    } else {
      map.addSource(RADIUS_SOURCE, { type: "geojson", data });
      map.addLayer({
        id: RADIUS_FILL,
        type: "fill",
        source: RADIUS_SOURCE,
        paint: { "fill-color": BRAND, "fill-opacity": 0.07 },
      });
      map.addLayer({
        id: RADIUS_LINE,
        type: "line",
        source: RADIUS_SOURCE,
        paint: { "line-color": BRAND, "line-width": 2 },
      });
    }

    if (!mapboxgl) return;
    if (!storeMarkerRef.current) {
      const dot = document.createElement("div");
      dot.style.cssText = `width:14px;height:14px;border-radius:9999px;background:${BRAND};border:2px solid #fff;box-shadow:0 0 0 1px ${BRAND}`;
      storeMarkerRef.current = new mapboxgl.Marker({ element: dot }).setLngLat([current.lng, current.lat]).addTo(map);
    } else {
      storeMarkerRef.current.setLngLat([current.lng, current.lat]);
    }
    storeMarkerRef.current.getElement().title = current.label ?? "Store";
  };

  /** Move (or create) the draggable pin. Never calls onPick: callers decide that. */
  const placePin = (pinLat: number, pinLng: number) => {
    const map = mapRef.current;
    const mapboxgl = libRef.current;
    if (!map || !mapboxgl) return;

    if (!pinRef.current) {
      const pin = new mapboxgl.Marker({ draggable: true, color: BRAND });
      pin.on("dragend", () => {
        // The browser dispatches the release's click before any timer runs.
        justDraggedRef.current = true;
        window.setTimeout(() => {
          justDraggedRef.current = false;
        }, 0);
        const at = pin.getLngLat();
        onPickRef.current(at.lat, at.lng);
      });
      pinRef.current = pin;
    }
    pinRef.current.setLngLat([pinLng, pinLat]).addTo(map);
    map.easeTo({ center: [pinLng, pinLat], zoom: Math.max(map.getZoom(), PIN_ZOOM) });
  };

  // One map per mount: every Map construction is a billed Mapbox map load.
  useEffect(() => {
    const token = getMapboxToken();
    if (!token) return;

    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let loaded = false;
    let created = false;

    const createMap = () => {
      created = true;
      void import("mapbox-gl")
        .then(({ default: mapboxgl }) => {
          if (cancelled) return;
          libRef.current = mapboxgl;

          const view = startView(originRef.current, districtIdRef.current);
          const map = new mapboxgl.Map({
            container,
            accessToken: token,
            style: MAPBOX_STYLES.street,
            center: [view.lng, view.lat],
            zoom: view.zoom,
            language: "en",
            cooperativeGestures: false,
          });
          mapRef.current = map;
          map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "bottom-right");

          // Before the first load an error means a bad token or blocked network: show the fallback.
          map.on("error", () => {
            if (loaded || mapRef.current !== map) return;
            map.remove();
            mapRef.current = null;
            setFailed(true);
          });
          map.on("load", () => {
            loaded = true;
          });
          map.on("style.load", () => {
          styleReadyRef.current = true;
          syncStoreLayers(map);
        });
          map.on("click", (e) => {
            // Releasing a dragged pin also fires a map click; dragend already reported it.
            if (justDraggedRef.current) return;
            placePin(e.lngLat.lat, e.lngLat.lng);
            onPickRef.current(e.lngLat.lat, e.lngLat.lng);
          });

          const current = positionRef.current;
          if (current.lat != null && current.lng != null) placePin(current.lat, current.lng);
        })
        .catch(() => {
          if (!cancelled) setFailed(true);
        });
    };

    // Create the map only once its container is visible: the checkout mounts both the
    // desktop and the mobile layout, and a hidden map would still be a billed load.
    // After creation the same observer keeps the canvas sized (sheets, toggles, rotation).
    const resizeObserver = new ResizeObserver(() => {
      if (container.clientWidth === 0 || container.clientHeight === 0) return;
      if (!created) createMap();
      else mapRef.current?.resize();
    });
    resizeObserver.observe(container);

    return () => {
      cancelled = true;
      resizeObserver.disconnect();
      pinRef.current?.remove();
      pinRef.current = null;
      storeMarkerRef.current?.remove();
      storeMarkerRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
      libRef.current = null;
      styleReadyRef.current = false;
    };
  }, []);

  // Follow the parent's pick (search result, "Use my location", saved address).
  useEffect(() => {
    if (lat != null && lng != null) {
      placePin(lat, lng);
    } else {
      pinRef.current?.remove();
      pinRef.current = null;
    }
  }, [lat, lng]);

  // Store origin arrives after delivery settings load, or changes: update in place.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    // Before style.load the handler there adds the layers from originRef.
    if (styleReadyRef.current) syncStoreLayers(map);
    if (originRef.current && positionRef.current.lat == null) {
      map.jumpTo({ center: [originRef.current.lng, originRef.current.lat], zoom: 11 });
    }
  }, [originLat, originLng, originRadiusKm, originLabel]);

  // A district change recentres an empty map; it never rebuilds it.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || originRef.current || positionRef.current.lat != null) return;
    const view = startView(null, districtId);
    map.jumpTo({ center: [view.lng, view.lat], zoom: view.zoom });
  }, [districtId]);

  const switchStyle = (key: MapStyleKey) => {
    if (key === styleKey) return;
    setStyleKey(key);
    styleReadyRef.current = false;
    // diff: false guarantees style.load, which re-adds the radius circle.
    // The two font fields are required by the typings; these are mapbox-gl's own defaults.
    mapRef.current?.setStyle(MAPBOX_STYLES[key], {
      diff: false,
      localFontFamily: undefined,
      localIdeographFontFamily: "sans-serif",
    });
  };

  if (failed) {
    return (
      <div className="flex h-64 w-full items-center justify-center rounded-xl border border-border bg-white px-4 text-center text-sm text-muted sm:h-72">
        {MAP_UNAVAILABLE}
      </div>
    );
  }

  return (
    <div className="relative h-64 w-full overflow-hidden rounded-xl border border-border sm:h-72">
      <div ref={containerRef} className="h-full w-full" />
      <div
        role="group"
        aria-label="Map view"
        className="absolute left-2 top-2 z-10 flex overflow-hidden rounded-lg border border-border bg-white text-xs font-semibold shadow-sm"
      >
        {(["street", "satellite"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => switchStyle(key)}
            aria-pressed={styleKey === key}
            className={`min-h-11 px-3 md:min-h-8 ${
              styleKey === key ? "text-white" : "text-gray-700 hover:bg-gray-50"
            }`}
            style={styleKey === key ? { background: BRAND } : undefined}
          >
            {key === "street" ? "Street" : "Satellite"}
          </button>
        ))}
      </div>
    </div>
  );
}
