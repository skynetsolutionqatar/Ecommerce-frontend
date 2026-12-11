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
import { CATEGORIES_KEY, useCategories } from "@/hooks/useCategories";
import { PRODUCTS_KEY } from "@/hooks/useProducts";
import { useDebounce } from "@/hooks/useDebounce";
import { categoryApi } from "@/lib/api/category.api";
import { LIST_PAGE_SIZE } from "@/lib/admin/client-pagination";
import { resolveParentName } from "@/lib/admin/category-form";
import { ADMIN_ROUTES } from "@/lib/config";
import { showError, showSuccess } from "@/lib/toast";
import { formatDate } from "@/lib/utils";
import { productImageSurfaceClass, withProductImageBlend } from "@/lib/store/product-image-utils";
import type { ApiCategory } from "@/types/category.types";

const ACTIVE_OPTIONS = [
  { label: "Active", value: "true" },
  { label: "Inactive", value: "false" },
];

const BULK_STATUS_OPTIONS = [
  { label: "Active", value: "true" },
  { label: "Inactive", value: "false" },
];

export default function AdminCategoriesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const selection = useListSelection();
  const selectAllRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [page, setPage] = useState(1);
  const [bulkStatus, setBulkStatus] = useState("");
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const debouncedSearch = useDebounce(search);
  const limitMessage = "Select up to 100 categories at a time";

  const { data, isLoading, isError } = useCategories({
    search: debouncedSearch || undefined,
    page,
    limit: LIST_PAGE_SIZE,
    sortBy: "createdAt",
    sortOrder: "desc",
    ...(activeFilter === "true"
      ? { isActive: true }
      : activeFilter === "false"
        ? { isActive: false }
        : {}),
  });

  const categories = data?.categories ?? [];
  const pagination = data?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const total = pagination?.total ?? categories.length;

  const handlers = useMemo(
    () => ({
      onSearch: (value: string) => {
        setSearch(value);
        setPage(1);
        selection.clear();
      },
      onActive: (value: string) => {
        setActiveFilter(value);
        setPage(1);
        selection.clear();
      },
    }),
    [selection.clear]
  );

  const pageIds = categories.map((cat) => cat._id);
  const pageCheck = selection.pageState(pageIds);

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = pageCheck.some;
  }, [pageCheck.some]);

  const refreshList = () => {
    void queryClient.invalidateQueries({ queryKey: [CATEGORIES_KEY] });
    void queryClient.invalidateQueries({ queryKey: [PRODUCTS_KEY] });
    selection.clear();
    setBulkStatus("");
  };

  const applyBulkStatus = async () => {
    if ((bulkStatus !== "true" && bulkStatus !== "false") || selection.count < 1) return;
    setBulkBusy(true);
    try {
      const res = await categoryApi.bulkStatus(selection.ids, bulkStatus === "true");
      showSuccess(`Updated status for ${res.data.matched} categor${res.data.matched === 1 ? "y" : "ies"}`);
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
      const res = await categoryApi.bulkDelete(selection.ids);
      showSuccess(`Deleted ${res.data.deleted} categor${res.data.deleted === 1 ? "y" : "ies"}`);
      refreshList();
    } catch (err) {
      showError(err, "Could not delete categories");
      throw err;
    } finally {
      setBulkBusy(false);
    }
  };

  return (
    <ListPageShell
      isLoading={isLoading}
      isError={isError}
      loadingMessage="Loading categories..."
      errorMessage="Failed to load categories"
    >
      <PageHeader
        title="Categories"
        description="Organize product categories"
        actionLabel="Add Category"
        onAction={() => router.push(`${ADMIN_ROUTES.categories}/add`)}
        btnClassName="rounded-md bg-black px-4 py-2 text-sm text-white"
      />

      <ListToolbar
        search={search}
        onSearchChange={handlers.onSearch}
        searchPlaceholder="Search categories..."
        filters={[
          {
            key: "active",
            value: activeFilter,
            placeholder: "All statuses",
            options: ACTIVE_OPTIONS,
            onChange: handlers.onActive,
          },
        ]}
      />

      <ListBulkBar
        count={selection.count}
        status={bulkStatus}
        statusOptions={BULK_STATUS_OPTIONS}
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
            showing={categories.length}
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
                  aria-label="Select all categories on this page"
                  checked={pageCheck.all}
                  disabled={pageIds.length === 0 || bulkBusy}
                  onChange={(e) => {
                    if (!selection.togglePage(pageIds, e.target.checked)) showError(limitMessage);
                  }}
                />
              </th>
              <th className="px-5 py-3 text-left">#</th>
              <th className="px-5 py-3 text-left">Category</th>
              <th className="px-5 py-3 text-left">Parent</th>
              <th className="px-5 py-3 text-left">Order</th>
              <th className="px-5 py-3 text-left">Status</th>
              <th className="px-5 py-3 text-left">Created</th>
            </tr>
          </thead>
          <tbody>
            {categories.length > 0 ? (
              categories.map((cat: ApiCategory, index: number) => (
                <tr
                  key={cat._id}
                  onClick={() => router.push(ADMIN_ROUTES.category(cat._id))}
                  className={`cursor-pointer border-t hover:bg-gray-50 ${selection.selected.has(cat._id) ? "bg-muted/60" : ""}`}
                >
                  <td className="px-3 py-4" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[#0a255d]"
                      aria-label={`Select ${cat.name}`}
                      checked={selection.selected.has(cat._id)}
                      onChange={() => {
                        if (!selection.toggle(cat._id)) showError(limitMessage);
                      }}
                    />
                  </td>
                  <td className="px-5 py-4 text-gray-400">
                    {(page - 1) * LIST_PAGE_SIZE + index + 1}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`h-10 w-10 shrink-0 overflow-hidden rounded-md border border-border ${productImageSurfaceClass}`}
                      >
                        {cat.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={cat.image}
                            alt=""
                            className={withProductImageBlend("h-full w-full object-contain p-1")}
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-gray-400">—</div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-gray-800">{cat.name}</p>
                        <p className="text-xs text-gray-500">{cat.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-gray-500">{resolveParentName(cat)}</td>
                  <td className="px-5 py-4">{cat.displayOrder ?? 0}</td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        cat.isActive !== false
                          ? "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400"
                          : "border border-slate-200 bg-slate-100 text-slate-700 dark:border-white/10 dark:bg-white/10 dark:text-slate-200"
                      }`}
                    >
                      {cat.isActive !== false ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-gray-500">
                    {cat.createdAt ? formatDate(cat.createdAt) : "—"}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="py-10 text-center text-gray-400">
                  No categories found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </ListTableCard>

      <AlertDialog open={statusOpen} onOpenChange={(open) => { if (!bulkBusy) setStatusOpen(open); }}>
        <AlertDialogContent className="z-[200] sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Change status?</AlertDialogTitle>
            <AlertDialogDescription>
              Set <strong>{selection.count}</strong> selected categor
              {selection.count === 1 ? "y" : "ies"} to{" "}
              <strong>{bulkStatus === "true" ? "Active" : bulkStatus === "false" ? "Inactive" : "the chosen status"}</strong>.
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
        itemName={`${selection.count} selected categor${selection.count === 1 ? "y" : "ies"}`}
        onConfirm={applyBulkDelete}
        loading={bulkBusy}
      />
    </ListPageShell>
  );
}
