"use client";

import { adminPanelCard } from "@/lib/admin/card-styles";
import { cn } from "@/lib/utils";
import ListFilterSelect from "./ListFilterSelect";

interface ListBulkBarProps {
  count: number;
  status: string;
  statusOptions: Array<{ label: string; value: string }>;
  onStatusChange: (value: string) => void;
  onApplyStatus: () => void;
  onDelete: () => void;
  onClear: () => void;
  busy?: boolean;
}

export default function ListBulkBar({
  count,
  status,
  statusOptions,
  onStatusChange,
  onApplyStatus,
  onDelete,
  onClear,
  busy = false,
}: ListBulkBarProps) {
  if (count < 1) return null;

  return (
    <div className={cn(adminPanelCard, "flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5")}>
      <span className="text-sm font-semibold text-foreground">{count} selected</span>
      <ListFilterSelect
        value={status}
        options={statusOptions}
        placeholder="Change status"
        onChange={onStatusChange}
        className={busy ? "pointer-events-none opacity-50" : ""}
      />
      <button
        type="button"
        disabled={busy || !status}
        onClick={onApplyStatus}
        className="inline-flex h-10 items-center rounded-md bg-[#0a255d] px-4 py-2 text-sm font-semibold text-white hover:bg-[#061a3d] disabled:opacity-40 dark:bg-[#061a3d]"
      >
        Apply status
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={onDelete}
        className="inline-flex h-10 items-center rounded-md border border-red-200 bg-card px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10"
      >
        Delete
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={onClear}
        className="inline-flex h-10 items-center rounded-md border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-muted/60 disabled:opacity-40"
      >
        Clear
      </button>
    </div>
  );
}
