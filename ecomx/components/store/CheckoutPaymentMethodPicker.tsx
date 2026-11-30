"use client";

import { CreditCard, Smartphone, Wallet } from "lucide-react";
import {
  CHECKOUT_PAYMENT_OPTIONS,
  type CheckoutPaymentMethodId,
} from "@/lib/store/checkout-payment-options";
import { showInfo } from "@/lib/toast";

const UNAVAILABLE_MSG =
  "This payment option isn't available yet — we're working on it. You can still pay with cash on delivery.";

function MethodGlyph({ id, glyph }: { id: CheckoutPaymentMethodId; glyph?: string }) {
  if (id === "cash_on_delivery") {
    return <Wallet className="h-5 w-5" strokeWidth={2} />;
  }
  if (id === "debit_credit_card") {
    return <CreditCard className="h-5 w-5" strokeWidth={2} />;
  }
  if (glyph && glyph.length <= 2) {
    return (
      <span className="text-sm font-extrabold leading-none" aria-hidden>
        {glyph}
      </span>
    );
  }
  return <Smartphone className="h-5 w-5" strokeWidth={2} />;
}

export default function CheckoutPaymentMethodPicker({
  selected,
  onSelect,
  layout = "stack",
}: {
  selected: CheckoutPaymentMethodId;
  onSelect: (id: CheckoutPaymentMethodId) => void;
  layout?: "stack" | "compact";
}) {
  const onPick = (id: CheckoutPaymentMethodId, available: boolean) => {
    if (!available) {
      showInfo(UNAVAILABLE_MSG);
      return;
    }
    onSelect(id);
  };

  return (
    <div className={layout === "stack" ? "flex flex-col gap-2" : "flex flex-col gap-1.5"}>
      <p className="text-xs font-semibold text-gray-500">Choose payment method</p>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {CHECKOUT_PAYMENT_OPTIONS.map((option) => {
          const active = selected === option.id;
          const disabled = !option.available;
          return (
            <li key={option.id}>
              <button
                type="button"
                onClick={() => onPick(option.id, option.available)}
                className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
                  active && option.available
                    ? "border-[#0a255d] bg-[#0a255d]/[0.06] shadow-sm"
                    : "border-gray-200 bg-white"
                } ${disabled ? "opacity-[0.92]" : ""}`}
                aria-pressed={active && option.available}
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                    active && option.available
                      ? "bg-[#0a255d] text-white"
                      : "bg-gray-100 text-gray-700"
                  }`}
                >
                  {option.glyph && option.id === "cash_on_delivery" ? (
                    <span className="text-lg" aria-hidden>
                      {option.glyph}
                    </span>
                  ) : (
                    <MethodGlyph id={option.id} glyph={option.glyph} />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="block text-[15px] font-bold text-gray-900">{option.label}</span>
                    {disabled ? (
                      <span className="rounded-full bg-red-300 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white/60 animate-pulse">
                        Coming soon
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-0.5 block text-xs text-gray-500">{option.description}</span>
                </span>
                <span
                  className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 ${
                    active && option.available ? "border-[#0a255d]" : "border-gray-300"
                  }`}
                  aria-hidden
                >
                  {active && option.available ? (
                    <span className="h-2.5 w-2.5 rounded-full bg-[#0a255d]" />
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}