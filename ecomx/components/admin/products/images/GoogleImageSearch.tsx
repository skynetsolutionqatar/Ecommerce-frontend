"use client";

import { useState } from "react";
import { useGoogleImageSearch } from "@/hooks/useGoogleImageSearch";
import { googleImageSearchUrl } from "@/lib/admin/product-image-status";
import { getApiErrorMessage } from "@/lib/api/errors";

interface GoogleImageSearchProps {
  initialQuery: string;
  onSelect: (url: string, thumbnail: string) => void;
  disabled?: boolean;
}

const btn =
  "inline-flex items-center justify-center rounded-md border border-border bg-card px-3 py-2 text-sm font-semibold hover:bg-muted/60 disabled:opacity-50";
const muted = "text-slate-600 dark:text-slate-300";

export default function GoogleImageSearch({ initialQuery, onSelect, disabled }: GoogleImageSearchProps) {
  const [query, setQuery] = useState(initialQuery);
  const [submitted, setSubmitted] = useState("");
  const { data, error, isFetching, refetch } = useGoogleImageSearch(submitted);
  const trimmed = query.replace(/\s+/g, " ").trim();

  const search = () => {
    if (trimmed.length < 2 || isFetching) return;
    if (trimmed === submitted) void refetch();
    else setSubmitted(trimmed);
  };

  // Not a <form>: this renders inside the product form, where a submit would bubble up.
  return (
    <div className="space-y-2 rounded-xl border border-border p-3">
      <p className={`text-sm font-semibold ${muted}`}>Search Google Images</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            search();
          }}
          maxLength={200}
          className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
          aria-label="Google Images search query"
        />
        <button
          type="button"
          className={`${btn} shrink-0 whitespace-nowrap`}
          disabled={trimmed.length < 2 || isFetching}
          onClick={search}
        >
          {isFetching ? "Searching..." : "Search Images"}
        </button>
      </div>

      {isFetching ? <p className={`text-sm ${muted}`}>Searching Google Images...</p> : null}
      {!isFetching && error ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {getApiErrorMessage(error, "Image search failed")}
        </p>
      ) : null}
      {!isFetching && !error && data && !data.results.length ? (
        <p className={`text-sm ${muted}`}>No images found. Try a different search.</p>
      ) : null}
      {!isFetching && !error && data?.results.length ? (
          <div className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3 md:grid-cols-5">
            {data.results.map((result, index) => (
              <button
                key={result.url}
                type="button"
                disabled={disabled}
                onClick={() => onSelect(result.url, result.thumbnail)}
                className="rounded-md border border-border bg-white p-1 hover:ring-2 hover:ring-[#0a255d]/40 disabled:opacity-50"
                aria-label={`Use search result ${index + 1}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={result.thumbnail}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-24 w-full object-contain"
                />
              </button>
            ))}
          </div>
      ) : null}

      <a
        href={googleImageSearchUrl(trimmed)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block text-sm font-semibold underline"
      >
        Open in Google Images
      </a>
      <p className={`text-xs ${muted}`}>Or copy an image address there and paste it as a URL.</p>
    </div>
  );
}
