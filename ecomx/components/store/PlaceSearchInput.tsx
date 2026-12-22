"use client";

import dynamic from "next/dynamic";

export interface PickedPlace {
  lat: number;
  lng: number;
  label: string;
}

export interface PlaceSearchInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onPick: (place: PickedPlace) => void;
  onClear?: () => void;
  origin?: { lat: number; lng: number };
  placeholder?: string;
  className?: string;
}

/** The Mapbox widget touches `window`, so it loads in the browser only. */
const PlaceSearchInput = dynamic<PlaceSearchInputProps>(
  () => import("@/components/store/PlaceSearchInputClient"),
  {
    ssr: false,
    loading: () => (
      <input
        type="search"
        disabled
        placeholder="Search building, landmark or area"
        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm"
      />
    ),
  }
);

export default PlaceSearchInput;
