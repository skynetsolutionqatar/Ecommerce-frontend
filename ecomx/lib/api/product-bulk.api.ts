import apiClient from "./client";
import { API_CONFIG, TOKEN_KEYS } from "@/lib/config";
import type { PaginationMeta } from "@/types/api.types";

export type BulkRowStatus = "valid" | "invalid" | "duplicate" | "imported" | "skipped";

export type BulkRowPreview = {
  row: number;
  status: BulkRowStatus;
  name: string;
  sku: string;
  errors: string[];
  productId?: string | null;
  preview?: {
    name: string;
    price: number;
    categoryId: string;
    sku: string;
    stock: number;
    brand: string;
    action?: "create" | "update";
  } | null;
  edit?: {
    name: string;
    sku: string;
    price: number | string;
    stock: number | string;
    brand: string;
    categoryCode: string;
  };
};

export type BulkRowEdit = {
  name: string;
  sku: string;
  price: number | string;
  stock: number | string;
  brand: string;
  categoryCode: string;
};

export type BulkValidateResult = {
  importId: string;
  idempotencyKey: string;
  fileName: string;
  status: string;
  totals: {
    total: number;
    valid: number;
    invalid: number;
    duplicate: number;
    imported: number;
    updated?: number;
  };
  rows: BulkRowPreview[];
};

function authHeaders(extra?: HeadersInit): HeadersInit {
  const headers: Record<string, string> = {
    "x-tenant-id": API_CONFIG.tenantId,
  };
  if (typeof window !== "undefined") {
    const token = localStorage.getItem(TOKEN_KEYS.access);
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  return { ...headers, ...(extra as Record<string, string>) };
}

async function downloadBlob(path: string, params?: Record<string, string>) {
  const qs = params ? `?${new URLSearchParams(params).toString()}` : "";
  const res = await fetch(`${API_CONFIG.baseURL}${path}${qs}`, {
    headers: authHeaders(),
  });
  if (!res.ok) {
    let message = "Download failed";
    try {
      const data = (await res.json()) as { message?: string };
      if (data?.message?.trim()) message = data.message.trim();
    } catch {
      /* keep fallback */
    }
    throw new Error(message);
  }
  return res.blob();
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const productBulkApi = {
  downloadTemplate: async () => {
    const blob = await downloadBlob("/products/bulk/template");
    triggerBlobDownload(blob, "product-import-template.xlsx");
  },

  exportProducts: async (params?: { search?: string; categoryId?: string; status?: string }) => {
    const cleaned: Record<string, string> = {};
    if (params?.search) cleaned.search = params.search;
    if (params?.categoryId) cleaned.categoryId = params.categoryId;
    if (params?.status) cleaned.status = params.status;
    const blob = await downloadBlob("/products/bulk/export", cleaned);
    triggerBlobDownload(blob, "products-export.xlsx");
  },

  validate: async (file: File, idempotencyKey?: string) => {
    const form = new FormData();
    form.append("file", file);
    if (idempotencyKey) form.append("idempotencyKey", idempotencyKey);
    const res = await apiClient.post<{ data: BulkValidateResult }>(
      "/products/bulk/validate",
      form,
      {
        headers: idempotencyKey ? { "x-idempotency-key": idempotencyKey } : undefined,
        timeout: 120000,
      }
    );
    return res.data.data;
  },

  updateRow: async (importId: string, row: number, changes: Partial<BulkRowEdit>) => {
    const res = await apiClient.patch<{ data: BulkValidateResult }>(
      `/products/bulk/history/${importId}/rows/${row}`,
      changes,
      { timeout: 120000 }
    );
    return res.data.data;
  },

  removeRow: async (importId: string, row: number) => {
    const res = await apiClient.delete<{ data: BulkValidateResult }>(
      `/products/bulk/history/${importId}/rows/${row}`,
      { timeout: 120000 }
    );
    return res.data.data;
  },

  confirm: async (payload: { importId: string; idempotencyKey?: string }) => {
    const res = await apiClient.post<{ data: BulkValidateResult }>("/products/bulk/confirm", payload, {
      timeout: 120000,
    });
    return res.data.data;
  },

  history: async (page = 1) => {
    const res = await apiClient.get<{
      data: { imports: Array<Record<string, unknown>>; pagination?: PaginationMeta };
    }>("/products/bulk/history", { params: { page, limit: 20 } });
    return res.data.data;
  },

  downloadErrors: async (importId: string) => {
    const blob = await downloadBlob(`/products/bulk/history/${importId}/errors`);
    triggerBlobDownload(blob, `import-errors-${importId}.xlsx`);
  },
};
