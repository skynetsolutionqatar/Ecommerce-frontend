"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/admin/utils/PageHeader";
import DeleteDialog from "@/components/admin/utils/DeleteDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ListBulkBar,
  ListPageShell,
  ListPagination,
  ListTableCard,
  ListToolbar,
  useListSelection,
} from "@/components/admin/shared";
import { useCategories } from "@/hooks/useCategories";
import { PRODUCTS_KEY, useProducts } from "@/hooks/useProducts";
import { useDebounce } from "@/hooks/useDebounce";
import { PRODUCT_STATUS } from "@/lib/Constant";
import { productApi } from "@/lib/api/product.api";
import { ADMIN_ROUTES } from "@/lib/config";
import { showError, showSuccess } from "@/lib/toast";
import { formatPrice } from "@/lib/utils";
import { productImageSurfaceClass, withProductImageBlend } from "@/lib/store/product-image-utils";
import ProductImageFinderLoader from "@/components/admin/products/images/ProductImageFinderLoader";
import {
  deriveProductImageStatus,
  productImageStatusClass,
  productImageStatusLabel,
} from "@/lib/admin/product-image-status";
import type { ApiProduct, ProductStatus } from "@/types/product.types";

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { label: "Active", value: PRODUCT_STATUS.ACTIVE },
  { label: "Draft", value: PRODUCT_STATUS.DRAFT },
  { label: "Archived", value: PRODUCT_STATUS.ARCHIVED },
];

const SOURCE_OPTIONS = [
  { label: "Bulk upload", value: "bulk" },
  { label: "Manual", value: "manual" },
];

const IMAGE_STATUS_OPTIONS = [
  { label: "Missing images", value: "missing" },
  { label: "Partial images", value: "partial" },
  { label: "Images complete", value: "complete" },
];

function statusBadge(status: string) {
  const map: Record<string, string> = {
    [PRODUCT_STATUS.ACTIVE]: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400",
    [PRODUCT_STATUS.DRAFT]: "border border-slate-200 bg-slate-100 text-slate-700 dark:border-white/10 dark:bg-white/10 dark:text-slate-200",
    [PRODUCT_STATUS.ARCHIVED]: "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400",
  };
  return map[status] ?? "border border-slate-200 bg-slate-100 text-slate-700 dark:border-white/10 dark:bg-white/10 dark:text-slate-200";
}

const SORT_OPTIONS = [{ label: "Shop order", value: "displayOrder" }];

export default function AdminProductsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const selection = useListSelection();
  const selectAllRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [source, setSource] = useState("");
  const [imageStatus, setImageStatus] = useState("");
  const [sortKey, setSortKey] = useState("");
  const [finderProduct, setFinderProduct] = useState<ApiProduct | null>(null);
  const [page, setPage] = useState(1);
  const [bulkStatus, setBulkStatus] = useState("");
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const debouncedSearch = useDebounce(search);

  const { data: categoryData, isLoading: categoriesLoading } = useCategories({
    limit: 200,
    sortBy: "name",
    sortOrder: "asc",
  });

  const categoryOptions = useMemo(
    () => (categoryData?.categories ?? []).map((cat) => ({ label: cat.name, value: cat._id })),
    [categoryData?.categories]
  );

  const { data, isLoading, isError } = useProducts({
    search: debouncedSearch || undefined,
    status: status ? (status as ProductStatus) : "all",
    categoryId: categoryId || undefined,
    bulkImported: source === "bulk" ? true : source === "manual" ? false : undefined,
    imageStatus:
      imageStatus === "missing" || imageStatus === "partial" || imageStatus === "complete"
        ? imageStatus
        : undefined,
    page,
    limit: PAGE_SIZE,
    sortBy: sortKey === "displayOrder" ? "displayOrder" : "createdAt",
    sortOrder: sortKey === "displayOrder" ? "asc" : "desc",
  });

  const products = data?.products ?? [];
  const pagination = data?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const total = pagination?.total ?? products.length;

  const resetPage = useMemo(
    () => ({
      onSearch: (value: string) => {
        setSearch(value);
        setPage(1);
        selection.clear();
      },
      onStatus: (value: string) => {
        setStatus(value);
        setPage(1);
        selection.clear();
      },
      onCategory: (value: string) => {
        setCategoryId(value);
        setPage(1);
        selection.clear();
      },
      onSource: (value: string) => {
        setSource(value);
        setPage(1);
        selection.clear();
      },
      onImageStatus: (value: string) => {
        setImageStatus(value);
        setPage(1);
        selection.clear();
      },
      onSort: (value: string) => {
        setSortKey(value);
        setPage(1);
        selection.clear();
      },
    }),
    [selection.clear]
  );

  const pageIds = products.map((product) => product._id);
  const pageCheck = selection.pageState(pageIds);
  const limitMessage = "Select up to 100 products at a time";

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = pageCheck.some;
  }, [pageCheck.some]);

  const refreshList = () => {
    void queryClient.invalidateQueries({ queryKey: [PRODUCTS_KEY] });
    selection.clear();
    setBulkStatus("");
  };

  const applyBulkStatus = async () => {
    if (!bulkStatus || selection.count < 1) return;
    setBulkBusy(true);
    try {
      const res = await productApi.bulkStatus(selection.ids, bulkStatus);
      showSuccess(`Updated status for ${res.data.matched} product(s)`);
      setStatusOpen(false);
      refreshList();
    } catch (err) {
      showError(err, "Could not update status");
    } finally {
      setBulkBusy(false);
    }
  };

  const applyBulkDelete = async () => {
    if (selection.count < 1) return;
    setBulkBusy(true);
    try {
      const res = await productApi.bulkDelete(selection.ids);
      showSuccess(`Deleted ${res.data.deleted} product(s)`);
      refreshList();
    } catch (err) {
      showError(err, "Could not delete products");
      throw err;
    } finally {
      setBulkBusy(false);
    }
  };

  const listLoading = isLoading || categoriesLoading;

  return (
    <ListPageShell
      isLoading={listLoading}
      isError={isError}
      loadingMessage="Loading products..."
      errorMessage="Failed to load products"
    >
      <PageHeader
        title="Products"
        description="Manage your product catalog"
        actions={
          <button
            type="button"
            onClick={() => router.push(`${ADMIN_ROUTES.products}/add`)}
            className="inline-flex items-center gap-2 rounded-md bg-black px-4 py-2 text-sm font-semibold text-white"
          >
            Add Product
          </button>
        }
      />

      <ListToolbar
        search={search}
        onSearchChange={resetPage.onSearch}
        searchPlaceholder="Search products..."
        filters={[
          {
            key: "category",
            value: categoryId,
            placeholder: "All categories",
            options: categoryOptions,
            onChange: resetPage.onCategory,
          },
          {
            key: "status",
            value: status,
            placeholder: "All statuses",
            options: STATUS_OPTIONS,
            onChange: resetPage.onStatus,
          },
          {
            key: "source",
            value: source,
            placeholder: "All sources",
            options: SOURCE_OPTIONS,
            onChange: resetPage.onSource,
          },
          {
            key: "imageStatus",
            value: imageStatus,
            placeholder: "All image statuses",
            options: IMAGE_STATUS_OPTIONS,
            onChange: resetPage.onImageStatus,
          },
          {
            key: "sort",
            value: sortKey,
            placeholder: "Newest first",
            options: SORT_OPTIONS,
            onChange: resetPage.onSort,
          },
        ]}
      >
        <button
          type="button"
          onClick={() => {
            setImageStatus("missing");
            setPage(1);
            selection.clear();
          }}
          className="ml-auto inline-flex items-center gap-2 rounded-md bg-[#0a255d] px-4 py-2 text-sm font-semibold text-white"
        >
          Find Images
        </button>
        <button
          type="button"
          onClick={() => router.push(ADMIN_ROUTES.productsBulk)}
          className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-muted/60"
        >
          Bulk upload
        </button>
      </ListToolbar>

      <ListBulkBar
        count={selection.count}
        status={bulkStatus}
        statusOptions={STATUS_OPTIONS}
        onStatusChange={setBulkStatus}
        onApplyStatus={() => setStatusOpen(true)}
        onDelete={() => setDeleteOpen(true)}
        onClear={selection.clear}
        busy={bulkBusy}
      />

      <ListTableCard
        footer={
          <ListPagination
            page={page}
            totalPages={totalPages}
            total={total}
            showing={products.length}
            onPageChange={setPage}
            hasNext={pagination?.hasNextPage}
          />
        }
      >
        <table className="admin-table w-full text-sm">
          <thead className="bg-gray-100 text-gray-700">
            <tr>
              <th className="px-3 py-3 text-left">
                <input
                  ref={selectAllRef}
                  type="checkbox"
                  className="h-4 w-4 accent-[#0a255d]"
                  aria-label="Select all products on this page"
                  checked={pageCheck.all}
                  disabled={pageIds.length === 0 || bulkBusy}
                  onChange={(e) => {
                    if (!selection.togglePage(pageIds, e.target.checked)) showError(limitMessage);
                  }}
                />
              </th>
              <th className="px-5 py-3 text-left">#</th>
              <th className="px-5 py-3 text-left">Product</th>
              <th className="px-5 py-3 text-left">Brand</th>
              <th className="px-5 py-3 text-left">Price</th>
              <th className="px-5 py-3 text-left">Stock</th>
              <th className="px-5 py-3 text-left">Display order</th>
              <th className="px-5 py-3 text-left">Status</th>
              <th className="px-5 py-3 text-left">Images</th>
            </tr>
          </thead>
          <tbody>
            {products.length > 0 ? (
              products.map((product: ApiProduct, index: number) => (
                <tr
                  key={product._id}
                  onClick={() => router.push(ADMIN_ROUTES.product(product._id))}
                  className={`cursor-pointer border-t hover:bg-gray-50 ${selection.selected.has(product._id) ? "bg-muted/60" : ""}`}
                >
                  <td className="px-3 py-4" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[#0a255d]"
                      aria-label={`Select ${product.name}`}
                      checked={selection.selected.has(product._id)}
                      onChange={() => {
                        if (!selection.toggle(product._id)) showError(limitMessage);
                      }}
                    />
                  </td>
                  <td className="px-5 py-4 text-gray-400">{(page - 1) * PAGE_SIZE + index + 1}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`h-10 w-10 shrink-0 overflow-hidden rounded-md border border-border ${productImageSurfaceClass}`}
                      >
                        {product.thumbnail ?? product.images?.[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.thumbnail ?? product.images?.[0]}
                            alt=""
                            className={withProductImageBlend("h-full w-full object-contain p-1")}
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-gray-400">—</div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-gray-800">{product.name}</p>
                        <p className="text-xs text-gray-500">{product.sku ?? product.slug}</p>
                        <button
                          type="button"
                          className="mt-1 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-semibold hover:bg-muted/60"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFinderProduct(product);
                          }}
                        >
                          Find Images
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-gray-500">{product.brand ?? "—"}</td>
                  <td className="px-5 py-4 font-medium">{formatPrice(product.price)}</td>
                  <td className={`px-5 py-4 font-medium ${product.isLowStock ? "text-red-600 dark:text-red-400" : ""}`}>
                    {product.stock ?? 0}
                  </td>
                  <td className="px-5 py-4 text-gray-700">
                    {product.displayOrder ?? "—"}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusBadge(product.status)}`}>
                        {product.status}
                      </span>
                      {product.bulkImported ? (
                        <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-medium text-sky-800 dark:bg-sky-500/15 dark:text-sky-300">
                          Bulk
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-5 py-4" onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-col items-start gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${productImageStatusClass(deriveProductImageStatus(product))}`}
                      >
                        {productImageStatusLabel(deriveProductImageStatus(product))}
                      </span>
                      <button
                        type="button"
                        className="rounded-md border border-border bg-card px-2.5 py-1 text-xs font-semibold hover:bg-muted/60"
                        onClick={() => setFinderProduct(product)}
                      >
                        Find Images
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={9} className="py-10 text-center text-gray-400">
                  No products found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </ListTableCard>

      {finderProduct ? (
        <ProductImageFinderLoader
          product={finderProduct}
          filters={{
            search: debouncedSearch || undefined,
            status: status ? (status as ProductStatus) : "all",
            categoryId: categoryId || undefined,
            bulkImported: source === "bulk" ? true : source === "manual" ? false : undefined,
          }}
          onClose={() => setFinderProduct(null)}
        />
      ) : null}

      <AlertDialog open={statusOpen} onOpenChange={(open) => { if (!bulkBusy) setStatusOpen(open); }}>
        <AlertDialogContent className="z-[200] sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Change status?</AlertDialogTitle>
            <AlertDialogDescription>
              Set <strong>{selection.count}</strong> selected product(s) to{" "}
              <strong className="capitalize">{bulkStatus || "the chosen status"}</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkBusy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={bulkBusy}
              onClick={(e) => {
                e.preventDefault();
                void applyBulkStatus();
              }}
            >
              {bulkBusy ? "Updating..." : "Apply"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        itemName={`${selection.count} selected product(s)`}
        onConfirm={applyBulkDelete}
        loading={bulkBusy}
      />
    </ListPageShell>
  );
}
