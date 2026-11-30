export type CheckoutPaymentMethodId =
  | "cash_on_delivery"
  | "debit_credit_card"
  | "apple_pay"
  | "google_pay"
  // | "samsung_pay";

export type CheckoutPaymentOption = {
  id: CheckoutPaymentMethodId;
  label: string;
  description: string;
  available: boolean;
  /** Emoji fallback when Lucide icon key is not used in compact rows */
  glyph?: string;
};

export const CHECKOUT_PAYMENT_OPTIONS: CheckoutPaymentOption[] = [
  {
    id: "cash_on_delivery",
    label: "Cash on delivery",
    description: "Pay when your order arrives",
    available: true,
    glyph: "💵",
  },
  {
    id: "debit_credit_card",
    label: "Debit / credit card",
    description: "Visa, Mastercard, and local cards",
    available: false,
    glyph: "💳",
  },
  {
    id: "apple_pay",
    label: "Apple Pay",
    description: "Pay securely with Apple Wallet",
    available: false,
    glyph: "",
  },
  {
    id: "google_pay",
    label: "Google Pay",
    description: "Fast checkout with Google",
    available: false,
    glyph: "G",
  },
  // {
  //   id: "samsung_pay",
  //   label: "Samsung Pay",
  //   description: "Tap to pay on Samsung devices",
  //   available: false,
  //   glyph: "S",
  // },
];

export const DEFAULT_CHECKOUT_PAYMENT: CheckoutPaymentMethodId = "cash_on_delivery";

export function checkoutPaymentLabel(id: CheckoutPaymentMethodId): string {
  return CHECKOUT_PAYMENT_OPTIONS.find((o) => o.id === id)?.label ?? "Cash on delivery";
}