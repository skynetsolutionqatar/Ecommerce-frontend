"use client";

import { CategoryIcons, resolveCategoryIcon } from "@/lib/store/category-icons";
import { tw } from "@/lib/theme";
import type { ApiCategory } from "@/types/category.types";

/** Icon strip of departments, shown under the search box on the shop tab pages (same look as the home header strip). */
export default function MobileCategoryStrip({
  departments,
  selectedId,
  onSelect,
}: {
  departments: ApiCategory[];
  selectedId?: string;
  onSelect: (departmentId?: string) => void;
}) {
  if (!departments.length) return null;

  const item = (key: string, label: string, icon: React.ReactNode, active: boolean, onClick: () => void) => (
    <button
      key={key}
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="mobile-chrome-title flex min-w-[56px] shrink-0 flex-col items-center gap-1 border-0 bg-transparent"
    >
      <span className="flex h-8 w-8 items-center justify-center [&_svg]:h-5 [&_svg]:w-5">{icon}</span>
      <span className="max-w-[68px] truncate text-center text-[10px] font-bold">{label}</span>
      <span className={`h-0.5 w-6 rounded-full ${active ? "bg-[#0a255d]" : "bg-transparent"}`} />
    </button>
  );

  return (
    <div
      className={`${tw.scrollbarHide} -mx-4 flex touch-pan-x gap-2.5 overflow-x-auto overscroll-x-contain px-4`}
      role="group"
      aria-label="Categories"
    >
      {item("all", "All", CategoryIcons.More, !selectedId, () => onSelect(undefined))}
      {departments.map((d) =>
        item(d._id, d.name, resolveCategoryIcon(d.name), selectedId === d._id, () => onSelect(d._id))
      )}
    </div>
  );
}
