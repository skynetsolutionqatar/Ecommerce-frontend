"use client";

import { FileText, Truck } from "lucide-react";
import { getDeliveryPromoText } from "@/lib/store/delivery-promo";
import type { PublicDeliverySettings } from "@/types/delivery-settings.types";

export default function MobileFreeDeliveryStrip({
  settings,
}: {
  settings?: PublicDeliverySettings | null;
}) {
  const promo = getDeliveryPromoText(settings ?? null);

  return (
    <div className="mobile-home-promo-strip mx-4 overflow-hidden rounded-lg">
      <div className="flex items-center gap-3 px-3.5 py-3">
        <span className="mobile-home-promo-strip__icon flex h-10 w-10 items-center justify-center rounded-full">
          <Truck className="mobile-home-section-link h-[22px] w-[22px]" strokeWidth={1.9} />
        </span>
        <p className="mobile-home-section-title flex-1 text-[13px] font-extrabold leading-[18px]">{promo}</p>
      </div>
      <div className="mobile-home-promo-strip__footer flex items-center justify-end gap-2 border-t px-3.5 py-2">
        <FileText className="mobile-chrome-muted h-[18px] w-[18px]" strokeWidth={1.7} />
        <span className="mobile-chrome-muted text-[10px] font-bold">Secure card checkout</span>
      </div>
    </div>
  );
}