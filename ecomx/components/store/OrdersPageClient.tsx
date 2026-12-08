"use client";

import { Suspense } from "react";
import OrdersPage from "@/components/Orders";
import OrderPlacedPushPrompt from "@/components/store/OrderPlacedPushPrompt";
import { useStore } from "@/components/StoreProvider";
import { useRouter } from "next/navigation";
import { selectIsAuthenticated, useAuthStore } from "@/store/auth.store";

export default function OrdersPageClient() {
  const router = useRouter();
  const { setLoginOpen, openRegisterPage } = useStore();
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isLoggedIn = useAuthStore(selectIsAuthenticated);

  return (
    <>
      <Suspense fallback={null}>
        <OrderPlacedPushPrompt />
      </Suspense>
      <OrdersPage
        onBack={() => router.back()}
        isLoggedIn={isLoggedIn}
        isHydrated={isHydrated}
        onLoginOpen={() => setLoginOpen(true)}
        onRegisterOpen={openRegisterPage}
      />
    </>
  );
}
