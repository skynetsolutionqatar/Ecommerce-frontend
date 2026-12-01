"use client";

import { adminPanelCard, adminPanelCardPadding } from "@/lib/admin/card-styles";
import { cn } from "@/lib/utils";
import ListFilterSelect, { type ListFilterOption } from "./ListFilterSelect";
import ListSearchBar from "./ListSearchBar";

export type { ListFilterOption };

interface ListToolbarProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: Array<{
    key: string;
    value: string;
    placeholder?: string;
    options: ListFilterOption[];
    onChange: (value: string) => void;
    className?: string;
  }>;
  children?: React.ReactNode;
}

export default function ListToolbar({
  search,
  onSearchChange,
  searchPlaceholder,
  filters = [],
  children,
}: ListToolbarProps) {
  const showSearch = onSearchChange !== undefined;

  if (!showSearch && filters.length === 0 && !children) return null;

  return (
    <div className={cn(adminPanelCard, adminPanelCardPadding, "relative flex flex-wrap items-center gap-3")}>
      {showSearch && (
        <ListSearchBar
          value={search ?? ""}
          onChange={onSearchChange}
          placeholder={searchPlaceholder}
        />
      )}

      {filters.map((filter) => (
        <ListFilterSelect
          key={filter.key}
          value={filter.value}
          placeholder={filter.placeholder}
          options={filter.options}
          onChange={filter.onChange}
          className={filter.className}
        />
      ))}

      {children}
    </div>
  );
}
