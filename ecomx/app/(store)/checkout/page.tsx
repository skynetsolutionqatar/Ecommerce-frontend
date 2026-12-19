import { Suspense } from "react";
import dynamic from "next/dynamic";

const CheckoutPageClient = dynamic(
  () => import("@/components/store/CheckoutPageClient"),
  { loading: () => null }
);

export default function CheckoutPage() {
  // The client reads `?mode=buy-now`, so it needs a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <CheckoutPageClient />
    </Suspense>
  );
}
