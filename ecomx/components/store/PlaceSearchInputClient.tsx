"use client";

import { useState } from "react";
import { SearchBox } from "@mapbox/search-js-react";
import { getMapboxToken } from "@/lib/store/mapbox-config";
import { buildSearchBoxOptions, coordsFromRetrieve } from "@/lib/store/mapbox-geo";
import { searchBoxTheme } from "@/lib/store/mapbox-search-theme";
import type { PlaceSearchInputProps } from "@/components/store/PlaceSearchInput";

export const SEARCH_UNAVAILABLE = "Search is unavailable right now. Use the map or your location.";

/**
 * Mapbox Search Box (temporary geocoding). A pick only reports coordinates:
 * callers move their pin and run the backend delivery check; nothing from the
 * result is saved except the pin position.
 */
export default function PlaceSearchInputClient({
  id,
  value,
  onChange,
  onPick,
  onClear,
  origin,
  placeholder = "Search building, landmark or area",
  className = "",
}: PlaceSearchInputProps) {
  const token = getMapboxToken();
  // A revoked or URL-restricted pk. token fails every request; the widget only hides its list.
  const [searchFailed, setSearchFailed] = useState(false);

  if (!token) {
    return (
      <input
        id={id}
        type="search"
        disabled
        placeholder={SEARCH_UNAVAILABLE}
        className={`w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-500 ${className}`}
      />
    );
  }

  return (
    <div id={id} className={`min-w-0 ${className}`}>
      <SearchBox
        accessToken={token}
        options={buildSearchBoxOptions(origin)}
        theme={searchBoxTheme()}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        onClear={onClear}
        onSuggest={() => setSearchFailed(false)}
        onSuggestError={() => setSearchFailed(true)}
        onRetrieve={(res) => {
          const place = coordsFromRetrieve(res);
          if (place) onPick(place);
        }}
      />
      {searchFailed ? (
        <p role="status" className="mt-1 text-xs text-red-600">
          {SEARCH_UNAVAILABLE}
        </p>
      ) : null}
    </div>
  );
}
