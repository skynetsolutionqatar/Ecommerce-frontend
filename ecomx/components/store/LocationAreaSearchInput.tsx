"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Search, X } from "lucide-react";
import { searchAreas } from "@/lib/api/location.api";
import { isPhoneViewport } from "@/lib/store/mobile-chrome";
import { DEFAULT_COUNTRY_ID } from "@/types/location.types";
import type { ApiAreaSearchResult } from "@/types/location.types";

export function formatAreaSearchLabel(area: {
  name: string;
  districtName?: string;
}) {
  return area.districtName ? `${area.name}, ${area.districtName}` : area.name;
}

interface LocationAreaSearchInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onSelect?: (area: ApiAreaSearchResult) => void;
  onBlur?: () => void;
  onClear?: () => void;
  placeholder?: string;
  className?: string;
  wrapperClassName?: string;
  countryId?: string;
  disabled?: boolean;
  showSearchIcon?: boolean;
  clearable?: boolean;
  openDropdownOnlyAfterUserInput?: boolean;
  /**
   * `auto` = full modal on phone (input top + list below), inline dropdown on md+.
   * `modal` = always modal. `inline` = always combobox dropdown.
   */
  presentation?: "auto" | "modal" | "inline";
  modalTitle?: string;
}

function useAreaSearch(value: string, countryId: string, enabled: boolean) {
  const skipSearchAfterSelectRef = useRef(false);
  const [results, setResults] = useState<ApiAreaSearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    if (skipSearchAfterSelectRef.current) {
      skipSearchAfterSelectRef.current = false;
      return;
    }
    const term = value.trim();
    if (term.length < 1) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = window.setTimeout(() => {
      void searchAreas({ countryId, q: term })
        .then(setResults)
        .catch(() => setResults([]))
        .finally(() => setSearching(false));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [countryId, value, enabled]);

  return { results, searching, skipSearchAfterSelectRef };
}

function LocationSearchModal({
  open,
  title,
  value,
  placeholder,
  countryId,
  onClose,
  onChange,
  onSelect,
  onClear,
}: {
  open: boolean;
  title: string;
  value: string;
  placeholder: string;
  countryId: string;
  onClose: () => void;
  onChange: (value: string) => void;
  onSelect: (area: ApiAreaSearchResult) => void;
  onClear?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { results, searching, skipSearchAfterSelectRef } = useAreaSearch(
    value,
    countryId,
    open
  );

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      document.body.style.overflow = prev;
      window.clearTimeout(t);
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const showEmpty = value.trim().length >= 1 && !searching && results.length === 0;

  return createPortal(
    <div
      className="fixed inset-0 z-[520] flex items-stretch justify-center bg-black/50 p-0 md:items-center md:p-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex h-[var(--store-vh,100dvh)] w-full max-w-none flex-col overflow-hidden bg-white shadow-xl md:h-auto md:max-h-[min(88dvh,640px)] md:max-w-lg md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-100 px-4 py-3 pt-[max(12px,env(safe-area-inset-top))]">
          <h2 className="text-base font-extrabold text-gray-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="shrink-0 border-b border-gray-100 px-4 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              ref={inputRef}
              type="search"
              value={value}
              enterKeyHint="search"
              autoComplete="off"
              placeholder={placeholder}
              onChange={(e) => onChange(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-9 pr-10 text-[15px] outline-none focus:border-blue-400 focus:bg-white"
            />
            {value.trim() ? (
              <button
                type="button"
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100"
                aria-label="Clear"
                onClick={() => {
                  skipSearchAfterSelectRef.current = true;
                  onChange("");
                  onClear?.();
                  inputRef.current?.focus();
                }}
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
          <p className="mt-2 text-[11px] text-gray-500">
            Type an area name — results stay visible above the keypad.
          </p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-[max(16px,env(safe-area-inset-bottom))]">
          {value.trim().length < 1 ? (
            <p className="px-3 py-8 text-center text-sm text-gray-500">
              Start typing to search Qatar delivery areas.
            </p>
          ) : searching ? (
            <p className="px-3 py-6 text-sm text-gray-500">Searching...</p>
          ) : showEmpty ? (
            <p className="px-3 py-6 text-sm text-gray-500">
              No matching area. Keep typing or pick on the map.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100" role="listbox">
              {results.map((area) => (
                <li key={area._id}>
                  <button
                    type="button"
                    role="option"
                    className="flex w-full px-3 py-3.5 text-left text-[15px] text-gray-900 active:bg-gray-50"
                    onClick={() => {
                      skipSearchAfterSelectRef.current = true;
                      onSelect(area);
                      onClose();
                    }}
                  >
                    {formatAreaSearchLabel(area)}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

export default function LocationAreaSearchInput({
  id,
  value,
  onChange,
  onSelect,
  onBlur,
  onClear,
  placeholder = "Enter area (e.g. Lusail, West Bay)",
  className = "",
  wrapperClassName = "",
  countryId = DEFAULT_COUNTRY_ID,
  disabled = false,
  showSearchIcon = false,
  clearable = false,
  openDropdownOnlyAfterUserInput = false,
  presentation = "auto",
  modalTitle = "Choose location",
}: LocationAreaSearchInputProps) {
  const reactId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const selectingRef = useRef(false);
  const userEditedRef = useRef(!openDropdownOnlyAfterUserInput);
  const [modalOpen, setModalOpen] = useState(false);
  const [isPhone, setIsPhone] = useState(() =>
    typeof window !== "undefined" ? isPhoneViewport() : false
  );
  const [openResults, setOpenResults] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const sync = () => setIsPhone(isPhoneViewport());
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  const useModal =
    presentation === "modal" || (presentation === "auto" && isPhone);

  const { results, searching, skipSearchAfterSelectRef } = useAreaSearch(
    value,
    countryId,
    !useModal
  );

  useEffect(() => {
    if (useModal) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpenResults(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [useModal]);

  const handleSelect = (area: ApiAreaSearchResult) => {
    selectingRef.current = true;
    skipSearchAfterSelectRef.current = true;
    setOpenResults(false);
    setActiveIndex(-1);
    onChange(formatAreaSearchLabel(area));
    onSelect?.(area);
    window.setTimeout(() => {
      selectingRef.current = false;
    }, 0);
  };

  const handleBlur = () => {
    if (selectingRef.current) return;
    onBlur?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!openResults || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % results.length);
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? results.length - 1 : i - 1));
      return;
    }
    if (e.key === "Enter" && activeIndex >= 0 && results[activeIndex]) {
      e.preventDefault();
      handleSelect(results[activeIndex]);
      return;
    }
    if (e.key === "Escape") {
      setOpenResults(false);
      setActiveIndex(-1);
    }
  };

  const canClear = clearable && !disabled && value.trim().length > 0;
  const paddingClass = [
    showSearchIcon ? "pl-9" : "pl-3",
    canClear ? "pr-9" : "pr-3",
  ].join(" ");
  const showEmpty =
    openResults && value.trim().length >= 1 && !searching && results.length === 0;
  const listId = id ? `${id}-results` : `${reactId}-results`;

  const handleClear = () => {
    selectingRef.current = true;
    skipSearchAfterSelectRef.current = true;
    setOpenResults(false);
    setActiveIndex(-1);
    onChange("");
    onClear?.();
    window.setTimeout(() => {
      selectingRef.current = false;
    }, 0);
  };

  if (useModal) {
    return (
      <div className={`relative ${wrapperClassName}`}>
        <button
          type="button"
          id={id}
          disabled={disabled}
          onClick={() => !disabled && setModalOpen(true)}
          className={`relative flex w-full items-center text-left ${className}`}
          aria-haspopup="dialog"
          aria-expanded={modalOpen}
        >
          {showSearchIcon ? (
            <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-gray-400" />
          ) : null}
          <span
            className={`block w-full truncate ${paddingClass} ${
              value.trim() ? "text-gray-900" : "text-gray-400"
            }`}
          >
            {value.trim() || placeholder}
          </span>
        </button>
        {canClear ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleClear();
            }}
            className="absolute right-2 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700"
            aria-label="Clear location"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
        <LocationSearchModal
          open={modalOpen}
          title={modalTitle}
          value={value}
          placeholder={placeholder}
          countryId={countryId}
          onClose={() => {
            setModalOpen(false);
            onBlur?.();
          }}
          onChange={(next) => {
            userEditedRef.current = true;
            onChange(next);
          }}
          onSelect={handleSelect}
          onClear={onClear}
        />
      </div>
    );
  }

  return (
    <div ref={wrapRef} className={`relative ${wrapperClassName}`}>
      {showSearchIcon ? (
        <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-gray-400" />
      ) : null}
      <input
        ref={inputRef}
        id={id}
        type="text"
        value={value}
        disabled={disabled}
        enterKeyHint="search"
        onChange={(e) => {
          userEditedRef.current = true;
          onChange(e.target.value);
          setOpenResults(true);
        }}
        onFocus={() => {
          if (userEditedRef.current && results.length > 0) setOpenResults(true);
        }}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={openResults}
        aria-autocomplete="list"
        aria-controls={listId}
        className={`w-full ${paddingClass} ${className}`}
      />
      {canClear ? (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleClear}
          className="absolute right-2 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          aria-label="Clear location"
          title="Clear"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
      {openResults && value.trim().length >= 1 && (searching || results.length > 0 || showEmpty) ? (
        <div
          id={listId}
          role="listbox"
          className="absolute z-[1000] mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-lg"
        >
          {searching ? (
            <p className="px-3 py-2.5 text-sm text-gray-500">Searching...</p>
          ) : showEmpty ? (
            <p className="px-3 py-2.5 text-sm text-gray-500">
              No matching area. Keep typing or pick on the map.
            </p>
          ) : (
            results.map((area, index) => (
              <button
                key={area._id}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => handleSelect(area)}
                className={`flex w-full px-3 py-2.5 text-left text-sm text-gray-800 ${
                  index === activeIndex ? "bg-gray-100" : "hover:bg-gray-50"
                }`}
              >
                {formatAreaSearchLabel(area)}
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}