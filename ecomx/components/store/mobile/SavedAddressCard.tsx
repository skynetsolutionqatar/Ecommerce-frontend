"use client";

import { formatCustomerAddressLines } from "@/lib/store/customer-address-checkout";
import { Colors } from "@/lib/theme";
import type { CustomerAddress } from "@/types/customer.types";

/** Compact saved-address tile — parity with ecommerce-mobile-app `SavedAddressCard`. */
export default function SavedAddressCard({
  address,
  selected,
  onPress,
  onEdit,
  onRemove,
  onSetDefault,
}: {
  address: CustomerAddress;
  selected?: boolean;
  onPress?: () => void;
  onEdit?: () => void;
  onRemove?: () => void;
  onSetDefault?: () => void;
}) {
  const body = (
    <div
      className={`flex flex-col gap-1.5 rounded-xl border p-4 ${
        selected
          ? "border-[color:var(--mobile-chrome-accent)] bg-[color:var(--mobile-chrome-btn-bg)]"
          : "mobile-glass-panel border-[color:var(--mobile-glass-border)] !p-4"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        {address.label ? (
          <span className="mobile-chrome-muted text-[11px] font-extrabold uppercase tracking-wide">
            {address.label}
          </span>
        ) : null}
        {address.isDefault ? (
          <span
            className="rounded px-2 py-0.5 text-[10px] font-extrabold uppercase text-white"
            style={{ background: Colors.base_color }}
          >
            Default
          </span>
        ) : null}
        {selected ? (
          <span className="mobile-cart-cta rounded px-2 py-0.5 text-[10px] font-extrabold uppercase">
            Selected
          </span>
        ) : null}
      </div>
      <p className="mobile-chrome-title text-[15px] font-extrabold leading-snug">{address.fullName}</p>
      <p className="mobile-chrome-muted text-xs">{address.phone}</p>
      <p className="text-sm leading-5 text-[color:var(--mobile-chrome-muted)]">
        {formatCustomerAddressLines(address)}
      </p>

      {onEdit || onRemove || onSetDefault ? (
        <div className="mt-2 flex flex-wrap gap-3">
          {!address.isDefault && onSetDefault ? (
            <button
              type="button"
              onClick={onSetDefault}
              className="mobile-chrome-accent border-0 bg-transparent p-0 text-xs font-extrabold"
            >
              Set as default
            </button>
          ) : null}
          {onEdit ? (
            <button
              type="button"
              onClick={onEdit}
              className="mobile-chrome-accent border-0 bg-transparent p-0 text-xs font-extrabold"
            >
              Edit
            </button>
          ) : null}
          {onRemove ? (
            <button
              type="button"
              onClick={onRemove}
              className="border-0 bg-transparent p-0 text-xs font-extrabold text-red-600"
            >
              Remove
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );

  if (!onPress) return body;

  return (
    <button
      type="button"
      onClick={onPress}
      className="w-full border-0 bg-transparent p-0 text-left"
      aria-label={address.fullName}
    >
      {body}
    </button>
  );
}