"use client";

import SearchModal from "@/components/SearchModal";
import MobileSearchScreen from "@/components/store/mobile/MobileSearchScreen";
import type { Product } from "@/lib/types";

export default function StoreSearch({
  open,
  onClose,
  onProductSelect,
  categoryId,
  initialQuery = "",
}: {
  open: boolean;
  onClose: () => void;
  onProductSelect?: (product: Product) => void;
  categoryId?: string;
  initialQuery?: string;
}) {
  if (!open) return null;

  return (
    <>
      <MobileSearchScreen
        onClose={onClose}
        onProductSelect={onProductSelect}
        categoryId={categoryId}
        initialQuery={initialQuery}
      />
      <div className="hidden md:block">
        <SearchModal open onClose={onClose} onProductSelect={onProductSelect} />
      </div>
    </>
  );
}