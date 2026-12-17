"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orderAlertsApi } from "@/lib/api/order-alerts.api";
import type { UpdateOrderAlertsPayload } from "@/types/order-alerts.types";

const ORDER_ALERTS_KEY = "order-alerts";

export function useOrderAlerts() {
  return useQuery({
    queryKey: [ORDER_ALERTS_KEY],
    queryFn: async () => (await orderAlertsApi.get()).data.orderAlerts,
    meta: { toastOnError: true },
  });
}

export function useOrderAlertMutations() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: [ORDER_ALERTS_KEY] });

  const update = useMutation({
    mutationFn: (payload: UpdateOrderAlertsPayload) => orderAlertsApi.update(payload),
    onSettled: refresh,
    meta: { silentError: true },
  });

  // Refresh on failure too: the server records the failed result.
  const sendTest = useMutation({
    mutationFn: (id: string) => orderAlertsApi.sendTest(id),
    onSettled: refresh,
    meta: { silentError: true },
  });

  return { update, sendTest };
}
