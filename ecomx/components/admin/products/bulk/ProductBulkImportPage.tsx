"use client";

import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Download,
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  AlertTriangle,
  History,
  Pencil,
  Trash2,
} from "lucide-react";
import PageHeader from "@/components/admin/utils/PageHeader";
import { ListPageShell } from "@/components/admin/shared";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PRODUCTS_KEY } from "@/hooks/useProducts";
import { ADMIN_ROUTES } from "@/lib/config";
import { getApiErrorMessage } from "@/lib/api/errors";
import {
  productBulkApi,
  type BulkRowEdit,
  type BulkRowPreview,
  type BulkValidateResult,
} from "@/lib/api/product-bulk.api";
import { showError, showSuccess } from "@/lib/toast";
import { adminPanelCard, adminPanelCardPadding } from "@/lib/admin/card-styles";
import { cn } from "@/lib/utils";

function statusClass(status: string) {
  if (status === "valid" || status === "imported")
    return "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300";
  if (status === "duplicate")
    return "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300";
  return "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300";
}

export default function ProductBulkImportPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState<"template" | "validate" | "confirm" | "export" | "edit" | "remove" | null>(null);
  const [result, setResult] = useState<BulkValidateResult | null>(null);
  const [fileName, setFileName] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editRow, setEditRow] = useState<BulkRowPreview | null>(null);
  const [editForm, setEditForm] = useState<BulkRowEdit>({
    name: "",
    sku: "",
    price: "",
    stock: "",
    brand: "",
    categoryCode: "",
  });
  const [removeRow, setRemoveRow] = useState<BulkRowPreview | null>(null);

  const openEdit = (row: BulkRowPreview) => {
    setEditRow(row);
    setEditForm({
      name: row.edit?.name ?? row.name ?? "",
      sku: row.edit?.sku ?? row.sku ?? "",
      price: row.edit?.price ?? row.preview?.price ?? "",
      stock: row.edit?.stock ?? row.preview?.stock ?? "",
      brand: row.edit?.brand ?? row.preview?.brand ?? "",
      categoryCode: row.edit?.categoryCode ?? "",
    });
  };

  const saveEdit = async () => {
    if (!result?.importId || !editRow) return;
    setBusy("edit");
    try {
      const data = await productBulkApi.updateRow(result.importId, editRow.row, {
        name: String(editForm.name ?? ""),
        sku: String(editForm.sku ?? ""),
        price: editForm.price,
        stock: editForm.stock,
        brand: String(editForm.brand ?? ""),
        categoryCode: String(editForm.categoryCode ?? ""),
      });
      setResult(data);
      setEditRow(null);
      showSuccess("Row updated");
    } catch (err) {
      showError(getApiErrorMessage(err, "Could not update row"));
    } finally {
      setBusy(null);
    }
  };

  const confirmRemove = async () => {
    if (!result?.importId || !removeRow) return;
    setBusy("remove");
    try {
      const data = await productBulkApi.removeRow(result.importId, removeRow.row);
      setResult(data);
      setRemoveRow(null);
      showSuccess("Row removed");
    } catch (err) {
      showError(getApiErrorMessage(err, "Could not remove row"));
    } finally {
      setBusy(null);
    }
  };

  const resetFileInput = () => {
    if (inputRef.current) inputRef.current.value = "";
  };

  const onFile = useCallback(async (file: File | null) => {
    if (!file) return;
    if (!/\.xlsx$/i.test(file.name)) {
      showError("Only .xlsx files are supported. In Numbers: File → Export To → Excel.");
      resetFileInput();
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showError("File exceeds 5MB limit");
      resetFileInput();
      return;
    }
    if (file.size < 1) {
      showError("The selected file is empty");
      resetFileInput();
      return;
    }
    setBusy("validate");
    setFileName(file.name);
    try {
      const data = await productBulkApi.validate(file);
      setResult(data);
      showSuccess(
        `Validated ${data.totals.total} rows — ${data.totals.valid} valid, ${data.totals.invalid} invalid, ${data.totals.duplicate} duplicate`
      );
    } catch (err) {
      setResult(null);
      showError(getApiErrorMessage(err, "Validation failed"));
    } finally {
      setBusy(null);
      // Allow picking the same path again after edits (browser skips onChange otherwise)
      resetFileInput();
    }
  }, []);

  const openConfirm = () => {
    if (!result?.importId) return;
    if (result.totals.valid < 1) {
      showError("No valid products to import");
      return;
    }
    setConfirmOpen(true);
  };

  const confirmImport = async () => {
    if (!result?.importId) return;
    setBusy("confirm");
    try {
      const data = await productBulkApi.confirm({
        importId: result.importId,
        idempotencyKey: result.idempotencyKey,
      });
      setResult((prev) => ({
        ...data,
        fileName: data.fileName || prev?.fileName || "",
        idempotencyKey: data.idempotencyKey || prev?.idempotencyKey || "",
        rows: data.rows.map((row, i) => ({
          ...row,
          preview: row.preview ?? prev?.rows[i]?.preview ?? null,
        })),
      }));
      setConfirmOpen(false);
      void queryClient.invalidateQueries({ queryKey: [PRODUCTS_KEY] });
      showSuccess(
        data.totals.updated
          ? `Imported ${data.totals.imported} product(s) as draft, updated ${data.totals.updated}`
          : `Imported ${data.totals.imported} product(s) as draft`
      );
    } catch (err) {
      showError(getApiErrorMessage(err, "Import failed"));
    } finally {
      setBusy(null);
    }
  };

  return (
    <ListPageShell>
      <PageHeader
        title="Bulk product import"
        description="Rows 1–3 are locked help — start at row 4. CategorySlug* = category slug (e.g. Hardware → hardware). Stock is optional. ExistingProductId updates a product; blank cells keep the current value."
        showBackButton
        onBack={() => router.push(ADMIN_ROUTES.products)}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <section className={cn(adminPanelCard, adminPanelCardPadding, "space-y-3")}>
          <h2 className="text-sm font-semibold">1. Template</h2>
          <p className="text-xs text-muted-foreground">
            Red headers = required. Only <strong>rows 1–3</strong> are locked — enter products from{" "}
            <strong>row 4</strong> (all columns editable).
          </p>
          <button
            type="button"
            disabled={busy !== null}
            onClick={async () => {
              setBusy("template");
              try {
                await productBulkApi.downloadTemplate();
                showSuccess("Template downloaded");
              } catch (err) {
                showError(getApiErrorMessage(err, "Could not download template"));
              } finally {
                setBusy(null);
              }
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0a255d] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {busy === "template" ? "Downloading…" : "Download Excel template"}
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={async () => {
              setBusy("export");
              try {
                await productBulkApi.exportProducts();
                showSuccess("Products downloaded");
              } catch (err) {
                showError(getApiErrorMessage(err, "Could not download products"));
              } finally {
                setBusy(null);
              }
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-semibold hover:bg-muted/60 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {busy === "export" ? "Downloading…" : "Download products"}
          </button>
          <p className="text-xs text-muted-foreground">
            Use the downloaded file to update products. Keep ExistingProductId, change Stock or other fields, and leave cells blank to keep the current value.
          </p>
        </section>

        <section className={cn(adminPanelCard, adminPanelCardPadding, "space-y-3 lg:col-span-2")}>
          <h2 className="text-sm font-semibold">2. Upload & validate</h2>
          <p className="text-xs text-muted-foreground">
            Click to choose a file, or drag &amp; drop an <strong>.xlsx</strong> here. Both are
            allowed. (Numbers: Export To → Excel.)
          </p>
          <div
            role="button"
            tabIndex={0}
            aria-label="Upload Excel file — click or drag and drop"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                resetFileInput();
                inputRef.current?.click();
              }
            }}
            onDragEnter={(e) => {
              e.preventDefault();
              e.stopPropagation();
              dragDepth.current += 1;
              setDragging(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
              dragDepth.current = Math.max(0, dragDepth.current - 1);
              if (dragDepth.current === 0) setDragging(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              dragDepth.current = 0;
              setDragging(false);
              void onFile(e.dataTransfer.files?.[0] ?? null);
            }}
            onClick={() => {
              resetFileInput();
              inputRef.current?.click();
            }}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-10 text-center transition",
              dragging ? "border-[#0a255d] bg-blue-50/80" : "border-border bg-muted/30",
              busy === "validate" && "pointer-events-none opacity-60"
            )}
          >
            <Upload className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium">
              {busy === "validate"
                ? "Validating…"
                : dragging
                  ? "Drop to upload"
                  : "Click to browse · or drag & drop .xlsx"}
            </p>
            {fileName ? <p className="text-xs text-muted-foreground">Last: {fileName}</p> : null}
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="hidden"
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
            />
          </div>
        </section>
      </div>

      {result ? (
        <section className={cn(adminPanelCard, adminPanelCardPadding, "mt-4 space-y-4")}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">3. Preview & confirm</h2>
              <p className="text-xs text-muted-foreground">
                Session {String(result.importId).slice(-8)} · {result.fileName}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy !== null || result.totals.invalid + result.totals.duplicate < 1}
                onClick={() => {
                  void productBulkApi.downloadErrors(result.importId).catch((err) => {
                    showError(getApiErrorMessage(err, "Could not download error report"));
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" /> Error report
              </button>
              <button
                type="button"
                disabled={busy !== null || result.totals.valid < 1 || result.status === "confirmed"}
                onClick={openConfirm}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {busy === "confirm"
                  ? "Importing…"
                  : result.status === "confirmed"
                    ? "Import complete"
                    : `Import ${result.totals.valid} valid`}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {(
              [
                ["Total", result.totals.total],
                ["Valid", result.totals.valid],
                ["Invalid", result.totals.invalid],
                ["Duplicate", result.totals.duplicate],
                ["Imported", result.totals.imported],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="rounded-xl border border-border/70 bg-muted/40 px-3 py-2">
                <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">{label}</p>
                <p className="text-lg font-bold tabular-nums">{value}</p>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-muted/60 text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Row</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">SKU</th>
                  <th className="px-3 py-2">Price</th>
                  <th className="px-3 py-2">Stock</th>
                  <th className="px-3 py-2">Messages</th>
                  {result.status !== "confirmed" ? (
                    <th className="px-3 py-2 text-right">Actions</th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row) => (
                  <tr key={`${row.row}-${row.name}-${row.status}`} className="border-t border-border/60">
                    <td className="px-3 py-2 tabular-nums">{row.row}</td>
                    <td className="px-3 py-2">
                      <span className={cn("rounded-full px-2 py-0.5 font-semibold", statusClass(row.status))}>
                        {row.status}
                        {row.preview?.action === "update" ? " · update" : ""}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-medium">{row.name || "—"}</td>
                    <td className="px-3 py-2">{row.sku || "—"}</td>
                    <td className="px-3 py-2 tabular-nums">{row.preview?.price ?? "—"}</td>
                    <td className="px-3 py-2 tabular-nums">{row.preview?.stock ?? "—"}</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {row.errors?.length ? (
                        <span className="inline-flex items-start gap-1 text-red-600 dark:text-red-400">
                          <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                          {row.errors.join(" · ")}
                        </span>
                      ) : row.productId ? (
                        <Link
                          href={ADMIN_ROUTES.product(String(row.productId))}
                          className="font-semibold text-[#0a255d] underline"
                        >
                          Open product / add images
                        </Link>
                      ) : (
                        "OK"
                      )}
                    </td>
                    {result.status !== "confirmed" ? (
                      <td className="px-3 py-2">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            disabled={busy !== null}
                            onClick={() => openEdit(row)}
                            className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-semibold hover:bg-muted/60 disabled:opacity-40"
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            disabled={busy !== null}
                            onClick={() => setRemoveRow(row)}
                            className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40"
                          >
                            <Trash2 className="h-3 w-3" /> Remove
                          </button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <section className={cn(adminPanelCard, adminPanelCardPadding, "mt-4 space-y-2")}>
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <History className="h-4 w-4" /> After import
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
          <li>Products are created as <strong>draft</strong> without images.</li>
          <li>
            Open each product to upload images via the existing product editor, then set status to{" "}
            <strong>active</strong>.
          </li>
          <li>Before import, use Edit to fix a row or Remove to leave it out. Removing a duplicate can make the remaining row valid.</li>
          <li>Same file can be uploaded again. Rows already in the catalog are skipped; deleted products can be imported again.</li>
          <li>CategorySlug* accepts the Categories sheet slug, or a unique category name.</li>
          <li>Stock is optional. On update, blank Stock keeps the current quantity.</li>
          <li>To update, keep ExistingProductId from Download products. Blank cells do not overwrite.</li>
        </ul>
      </section>

      <Dialog open={!!editRow} onOpenChange={(open) => { if (!open && busy !== "edit") setEditRow(null); }}>
        <DialogContent className="z-[200] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit row {editRow?.row}</DialogTitle>
            <DialogDescription>Changes are checked again before import.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            {(
              [
                ["name", "Name"],
                ["categoryCode", "Category slug"],
                ["sku", "SKU"],
                ["brand", "Brand"],
                ["price", "Price"],
                ["stock", "Stock"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="grid gap-1 text-xs font-medium">
                {label}
                <Input
                  value={editForm[key] ?? ""}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, [key]: e.target.value }))}
                />
              </label>
            ))}
          </div>
          <DialogFooter>
            <button
              type="button"
              disabled={busy === "edit"}
              onClick={() => setEditRow(null)}
              className="rounded-md border border-border px-3 py-1.5 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy === "edit"}
              onClick={() => void saveEdit()}
              className="rounded-md bg-[#0a255d] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {busy === "edit" ? "Saving…" : "Save"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!removeRow}
        onOpenChange={(open) => {
          if (busy === "remove") return;
          if (!open) setRemoveRow(null);
        }}
      >
        <AlertDialogContent className="z-[200] sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this row?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{removeRow?.name || "This row"}</strong> will be left out of the import.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy === "remove"}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy === "remove"}
              onClick={(e) => {
                e.preventDefault();
                void confirmRemove();
              }}
              className="bg-red-600 hover:bg-red-700 disabled:opacity-60"
            >
              {busy === "remove" ? "Removing…" : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (busy === "confirm") return;
          setConfirmOpen(open);
        }}
      >
        <AlertDialogContent className="z-[200] sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Import as draft?</AlertDialogTitle>
            <AlertDialogDescription>
              Import <strong>{result?.totals.valid ?? 0}</strong> valid row(s). New products are saved as draft.
              Rows with ExistingProductId update that product. Blank cells, including Stock, keep the current value.
              Invalid and duplicate rows will be skipped.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy === "confirm"}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy === "confirm"}
              onClick={(e) => {
                e.preventDefault();
                void confirmImport();
              }}
              className="bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60"
            >
              {busy === "confirm" ? "Importing…" : "Confirm import"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ListPageShell>
  );
}
