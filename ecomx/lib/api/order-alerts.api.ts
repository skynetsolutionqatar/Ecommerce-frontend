import { apiGet, apiPatch, apiPost } from "./client";
import { encodeApiPathSegment } from "./path-segment";
import type { OrderAlertSettings, UpdateOrderAlertsPayload } from "@/types/order-alerts.types";

export const orderAlertsApi = {
  get: () => apiGet<{ orderAlerts: OrderAlertSettings }>("/order-alerts"),

  update: (payload: UpdateOrderAlertsPayload) =>
    apiPatch<{ orderAlerts: OrderAlertSettings }>("/order-alerts", payload),

  sendTest: (id: string) => apiPost(`/order-alerts/recipients/${encodeApiPathSegment(id)}/test`),
};
