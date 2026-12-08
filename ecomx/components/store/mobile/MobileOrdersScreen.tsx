"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import MobileOrderListCard from "@/components/store/mobile/MobileOrderListCard";
import MobileStackHeader from "@/components/store/mobile/MobileStackHeader";
import { useMyOrders } from "@/hooks/useOrders";
import { ORDER_STATUS, ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/Constant";
import { orderApi } from "@/lib/api/order.api";
import { getApiErrorMessage } from "@/lib/api/errors";
import { backOrHome } from "@/lib/store/store-navigation";
import { ROUTES } from "@/lib/routes";
import { showError, showSuccess } from "@/lib/toast";
import { selectIsAuthenticated, useAuthStore } from "@/store/auth.store";
import type { ApiOrder } from "@/types/order.types";

type OrderFilter = OrderStatus | "all";

const FILTER_TABS: { key: OrderFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: ORDER_STATUS.PENDING, label: ORDER_STATUS_LABEL[ORDER_STATUS.PENDING] },
  { key: ORDER_STATUS.CONFIRMED, label: ORDER_STATUS_LABEL[ORDER_STATUS.CONFIRMED] },
  { key: ORDER_STATUS.PROCESSING, label: ORDER_STATUS_LABEL[ORDER_STATUS.PROCESSING] },
  { key: ORDER_STATUS.SHIPPED, label: ORDER_STATUS_LABEL[ORDER_STATUS.SHIPPED] },
  { key: ORDER_STATUS.DELIVERED, label: ORDER_STATUS_LABEL[ORDER_STATUS.DELIVERED] },
  { key: ORDER_STATUS.CANCELLED, label: ORDER_STATUS_LABEL[ORDER_STATUS.CANCELLED] },
];

function OrdersSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="mobile-skeleton h-[172px] rounded-xl" />
      ))}
    </div>
  );
}

export default function MobileOrdersScreen({
  onLoginOpen,
  onRegisterOpen,
}: {
  onLoginOpen: () => void;
  onRegisterOpen?: () => void;
}) {
  const handleRegisterOpen = onRegisterOpen ?? onLoginOpen;
  const router = useRouter();
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isLoggedIn = useAuthStore(selectIsAuthenticated);
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [invoiceBusyId, setInvoiceBusyId] = useState<string | null>(null);
  const invoiceInFlight = useRef(false);

  const { data, isLoading, isError, refetch, isFetching } = useMyOrders(
    { limit: 50, sortBy: "createdAt", sortOrder: "desc" },
    isHydrated && isLoggedIn
  );

  const orders = data?.orders ?? [];
  const filtered = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  const handleDownloadInvoice = useCallback(async (order: ApiOrder) => {
    if (invoiceInFlight.current) return;
    invoiceInFlight.current = true;
    setInvoiceBusyId(order._id);
    try {
      await orderApi.downloadMyInvoice(order._id);
      showSuccess("Invoice downloaded");
    } catch (err) {
      showError(getApiErrorMessage(err, "Could not create the invoice PDF."));
    } finally {
      invoiceInFlight.current = false;
      setInvoiceBusyId(null);
    }
  }, []);

  const subtitle =
    isLoggedIn && filtered.length
      ? `${filtered.length} ${filtered.length === 1 ? "order" : "orders"}`
      : undefined;

  return (
    <div className="mobile-canvas-bg flex min-h-[100dvh] flex-col pb-[calc(var(--mobile-tab-bar-footprint,var(--mobile-tab-bar-space,88px))+16px)] lg:hidden">
      <MobileStackHeader
        onBack={() => backOrHome(router)}
        onHome={() => router.push(ROUTES.home)}
        title="My orders"
        subtitle={subtitle}
      />

      {isLoggedIn && orders.length > 0 ? (
        <div className="mobile-chrome-header shrink-0 border-b px-0 py-3">
          <div className="flex gap-2 overflow-x-auto px-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold ${
                  filter === tab.key ? "bg-[#0a255d] text-white" : "mobile-glass-panel mobile-glass-muted"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-3">
        {!isHydrated ? (
          <p className="py-12 text-center text-sm text-muted">Loading...</p>
        ) : !isLoggedIn ? (
          <div className="flex flex-1 flex-col items-center justify-center px-2 py-16 text-center">
            <p className="mobile-glass-label text-lg font-extrabold">Sign in to view your orders</p>
            <p className="mobile-glass-muted mt-2 text-sm">Your order history and delivery updates live here.</p>
            <div className="mt-6 flex w-full max-w-sm flex-col gap-2">
              <button
                type="button"
                onClick={onLoginOpen}
                className="h-12 w-full rounded-xl border-0 bg-[#0a255d] text-base font-bold text-white"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={handleRegisterOpen}
                className="h-11 w-full rounded-xl border border-gray-300 bg-white text-[15px] font-bold text-gray-800"
              >
                Create account
              </button>
            </div>
          </div>
        ) : isLoading ? (
          <OrdersSkeleton />
        ) : isError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="mb-3 text-sm text-red-700">Failed to load orders.</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700"
            >
              Retry
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="mobile-glass-label text-base font-extrabold">
              {filter === "all" ? "No orders yet" : `No ${FILTER_TABS.find((t) => t.key === filter)?.label?.toLowerCase() ?? filter} orders`}
            </p>
            <p className="mobile-glass-muted mt-2 text-sm">
              {filter === "all" ? "When you place an order it shows up here." : "Try a different filter."}
            </p>
            <button
              type="button"
              onClick={() =>
                filter === "all" ? router.push(ROUTES.home) : setFilter("all")
              }
              className="mt-6 h-12 w-full max-w-sm rounded-xl border-0 bg-[#0a255d] text-base font-bold text-white"
            >
              {filter === "all" ? "Start shopping" : "Show all orders"}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {isFetching && !isLoading ? (
              <p className="mobile-glass-muted text-center text-xs">Refreshing…</p>
            ) : null}
            {filtered.map((order) => (
              <MobileOrderListCard
                key={order._id}
                order={order}
                onPress={() => router.push(ROUTES.orderDetail(order._id))}
                onDownloadInvoice={
                  order.status === ORDER_STATUS.DELIVERED
                    ? () => void handleDownloadInvoice(order)
                    : undefined
                }
                invoiceBusy={invoiceBusyId === order._id}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}