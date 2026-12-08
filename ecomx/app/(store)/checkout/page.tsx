import dynamic from "next/dynamic";

const CheckoutPageClient = dynamic(
  () => import("@/components/store/CheckoutPageClient"),
  { loading: () => null }
);

export default function CheckoutPage() {
  return <CheckoutPageClient />;
}