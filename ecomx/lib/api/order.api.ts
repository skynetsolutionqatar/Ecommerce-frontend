import { TOKEN_KEYS } from "@/lib/config";
import { invoiceFilename } from "@/lib/invoice/invoice-utils";
import { apiResourcePath } from "@/lib/api/path-segment";
import { apiGet, apiPatch, apiPost, triggerBrowserDownload } from "./client";
import type { PaginationMeta } from "@/types/api.types";
import type {
  ApiOrder,
  OrderQueryParams,
  OrderStats,
  PlaceOrderPayload,
  UpdateOrderStatusPayload,
} from "@/types/order.types";

function toOrderQueryParams(params?: OrderQueryParams): Record<string, unknown> | undefined {
  if (!params) return undefined;
  const { startDate, endDate, ...rest } = params;
  return {
    ...rest,
    from: rest.from ?? startDate,
    to: rest.to ?? endDate,
  };
}

export const orderApi = {
  place: (payload: PlaceOrderPayload) =>
    apiPost<{ order: ApiOrder }>("/orders", payload),

  getMyOrders: (params?: OrderQueryParams) =>
    apiGet<{ orders: ApiOrder[] }>("/orders/my", toOrderQueryParams(params)),

  getMyOrder: (id: string) => apiGet<{ order: ApiOrder }>(apiResourcePath("/orders/my", id)),

  track: (orderNumber: string) =>
    apiGet<{ order: ApiOrder }>(apiResourcePath("/orders/my/track", orderNumber)),

  cancel: (id: string) => apiPatch<{ order: ApiOrder }>(apiResourcePath("/orders/my", id, "cancel")),

  // Admin
  getStats: () => apiGet<OrderStats>("/orders/stats"),

  getAll: (params?: OrderQueryParams) =>
    apiGet<{ orders: ApiOrder[] }>("/orders", toOrderQueryParams(params)),

  getById: (id: string) => apiGet<{ order: ApiOrder }>(apiResourcePath("/orders", id)),

  updateStatus: (id: string, payload: UpdateOrderStatusPayload) =>
    apiPatch<{ order: ApiOrder }>(apiResourcePath("/orders", id, "status"), payload),

  downloadMyInvoice: async (id: string) => {
    const token =
      typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEYS.access) : null;
    if (!token) {
      throw new Error("Sign in to download your invoice.");
    }

    const res = await fetch(`/api${apiResourcePath("/orders/my", id, "invoice")}`, {
      headers: { Authorization: `Bearer ${token}` },
      credentials: "same-origin",
    });

    if (!res.ok) {
      const contentType = res.headers.get("Content-Type") ?? "";
      if (contentType.includes("application/json")) {
        const body = (await res.json()) as { message?: string };
        throw new Error(body.message ?? "Could not download invoice");
      }
      throw new Error("Could not download invoice");
    }

    const blob = await res.blob();
    const orderRes = await orderApi.getMyOrder(id);
    triggerBrowserDownload(blob, invoiceFilename(orderRes.data.order.orderNumber));
  },

  downloadInvoice: async (id: string) => {
    const { buildInvoicePayload } = await import("@/lib/invoice/invoice-utils");
    const { generateInvoicePdfBlob } = await import("@/lib/invoice/generate-invoice-pdf");
    const res = await orderApi.getById(id);
    const origin = typeof window !== "undefined" ? window.location.origin : undefined;
    const payload = buildInvoicePayload(res.data.order);
    const blob = await generateInvoicePdfBlob(payload, { origin });
    triggerBrowserDownload(blob, payload.filename);
  },
};

export type OrdersResult = { orders: ApiOrder[]; pagination?: PaginationMeta };

export async function fetchMyOrders(params?: OrderQueryParams): Promise<OrdersResult> {
  const res = await orderApi.getMyOrders(params);
  return { orders: res.data.orders, pagination: res.pagination };
}

export async function fetchOrders(params?: OrderQueryParams): Promise<OrdersResult> {
  const res = await orderApi.getAll(params);
  return { orders: res.data.orders, pagination: res.pagination };
}

export async function fetchOrderStats(): Promise<OrderStats> {
  const res = await orderApi.getStats();
  return res.data;
}
