"use client";

import { ChevronRight, FileDown } from "lucide-react";
import StoreImage from "@/components/StoreImage";
import MobileOrderStatusPill from "@/components/store/mobile/MobileOrderStatusPill";
import { ORDER_STATUS } from "@/lib/Constant";
import { formatDate, formatPrice } from "@/lib/utils";
import { productImageSurfaceClass } from "@/lib/store/product-image-utils";
import { orderTotal, type ApiOrder } from "@/types/order.types";

function itemImageSrc(item: ApiOrder["items"][number]) {
  return item.thumbnail ?? item.image ?? "/images/products/placeholder.png";
}

function itemsLabel(count: number) {
  return `${count} ${count === 1 ? "item" : "items"}`;
}

export default function MobileOrderListCard({
  order,
  onPress,
  onDownloadInvoice,
  invoiceBusy,
}: {
  order: ApiOrder;
  onPress: () => void;
  onDownloadInvoice?: () => void;
  invoiceBusy?: boolean;
}) {
  const preview = order.items.slice(0, 3);
  const hidden = order.items.length - preview.length;
  const first = order.items[0];
  const total = orderTotal(order);
  const isDelivered = order.status === ORDER_STATUS.DELIVERED;

  return (
    <article className="mobile-glass-panel overflow-hidden rounded-xl">
      <button type="button" onClick={onPress} className="mobile-glass-row w-full border-0 bg-transparent p-0 text-left">
        <div className="flex flex-col gap-3 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <MobileOrderStatusPill status={order.status} />
            <span className="mobile-glass-muted shrink-0 text-xs">{formatDate(order.createdAt)}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex shrink-0 gap-1.5">
              {preview.map((item, index) => (
                <div
                  key={`${item.productId}-${index}`}
                  className={`relative h-14 w-14 overflow-hidden rounded-md border border-[color:var(--mobile-glass-divider)] ${productImageSurfaceClass}`}
                >
                  <StoreImage src={itemImageSrc(item)} alt="" className="h-full w-full object-contain p-1" />
                  {index === preview.length - 1 && hidden > 0 ? (
                    <span className="absolute inset-0 flex items-center justify-center rounded-md bg-black/50 text-xs font-extrabold text-white">
                      +{hidden}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <p className="mobile-glass-label line-clamp-2 text-sm font-semibold leading-[19px]">
                {first?.name ?? "No items"}
              </p>
              <p className="mobile-glass-muted mt-0.5 text-xs">{itemsLabel(order.items.length)}</p>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[color:var(--mobile-glass-divider)] pt-3">
            <p className="mobile-glass-muted text-xs">
              Order <span className="mobile-glass-label font-bold">#{order.orderNumber}</span>
            </p>
            <span className="flex items-center gap-0.5">
              <span className="mobile-glass-label text-base font-extrabold">{formatPrice(total)}</span>
              <ChevronRight className="h-4 w-4 text-gray-400" strokeWidth={2.2} />
            </span>
          </div>
        </div>
      </button>

      {isDelivered && onDownloadInvoice ? (
        <div className="border-t border-[color:var(--mobile-glass-divider)] px-3.5 py-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDownloadInvoice();
            }}
            disabled={invoiceBusy}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-50 py-2 text-xs font-bold text-[#0a255d] disabled:opacity-60"
          >
            <FileDown className="h-4 w-4" strokeWidth={2} />
            {invoiceBusy ? "Preparing invoice…" : "Download invoice"}
          </button>
        </div>
      ) : null}
    </article>
  );
}