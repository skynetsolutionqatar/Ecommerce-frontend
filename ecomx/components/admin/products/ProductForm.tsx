"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import ProductImageFinderLoader from "@/components/admin/products/images/ProductImageFinderLoader";
import { MAX_PRODUCT_IMAGES } from "@/lib/admin/product-image-status";
import { useFormik } from "formik";
import {
  FormCheckbox,
  FormInput,
  FormNumberInput,
  FormSection,
  FormSelect,
  FormTextarea,
} from "@/components/admin/form";
import PageHeader from "@/components/admin/utils/PageHeader";
import { useCategories } from "@/hooks/useCategories";
import {
  appendImagesToField,
  defaultProductFormValues,
  parseImagesField,
  productValidationSchema,
  resolveCategoryId,
  resolveCategoryName,
  sameImageUrl,
  toCreateProductPayload,
  toProductFormValues,
} from "@/lib/admin/product-form";
import { PRODUCT_FORM_ID } from "@/lib/admin/form-footer";
import { PRODUCT_STATUS } from "@/lib/Constant";
import { slugify } from "@/lib/utils";
import type { ApiProduct, CreateProductPayload } from "@/types/product.types";
import type { UploadedImage } from "@/lib/api/upload.api";
import ImageUpload from "@/components/ImageUpload";

export const PRODUCT_FORM_TABS = [
  { key: "identity", label: "Identity" },
  { key: "description", label: "Description" },
  { key: "pricing", label: "Pricing" },
  { key: "inventory", label: "Inventory" },
  { key: "media", label: "Media" },
  { key: "shipping", label: "Shipping" },
  { key: "status", label: "Status" },
] as const;

const ProductImageSearchDialog = dynamic(
  () => import("@/components/admin/products/images/ProductImageSearchDialog"),
  { ssr: false }
);

const formGridClass =
  "grid grid-cols-1 gap-x-16 gap-y-6 md:grid-cols-2 lg:grid-cols-3";

interface ProductFormProps {
  initialProduct?: ApiProduct;
  isEdit?: boolean;
  isPending?: boolean;
  onSubmit: (payload: CreateProductPayload) => void | Promise<void>;
  onImagesUpdated?: () => void;
}

function ProductForm({
  initialProduct,
  isEdit = false,
  isPending = false,
  onSubmit,
  onImagesUpdated,
}: ProductFormProps) {
  const [finderOpen, setFinderOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { data: categoryData, isLoading: categoriesLoading } = useCategories({
    limit: 100,
    sortBy: "name",
    sortOrder: "asc",
  });
  const categories = categoryData?.categories ?? [];

  const categoryOptions = useMemo(() => {
    const options = categories.map((cat) => ({ label: cat.name, value: cat._id }));
    const currentId = initialProduct ? resolveCategoryId(initialProduct) : "";

    if (currentId && !options.some((option) => option.value === currentId)) {
      options.unshift({
        label: resolveCategoryName(initialProduct),
        value: currentId,
      });
    }

    return options;
  }, [categories, initialProduct]);

  const statusOptions = useMemo(
    () =>
      Object.values(PRODUCT_STATUS).map((status) => ({
        label: status.charAt(0).toUpperCase() + status.slice(1),
        value: status,
      })),
    []
  );

  const formik = useFormik({
    initialValues: initialProduct ? toProductFormValues(initialProduct) : defaultProductFormValues,
    validationSchema: productValidationSchema,
    enableReinitialize: true,
    validateOnChange: true,
    validateOnBlur: true,
    onSubmit: async (values) => {
      await onSubmit(toCreateProductPayload(values));
    },
  });

  const { handleChange, handleBlur, values, errors, touched, handleSubmit, setFieldValue } =
    formik;

  // New products in a Software / ERP category default to quote-only (still editable).
  useEffect(() => {
    if (isEdit || !values.categoryId) return;
    const name = categories.find((c) => c._id === values.categoryId)?.name ?? "";
    if (/software|erp/i.test(name)) void setFieldValue("quoteOnly", true);
  }, [values.categoryId, categories, isEdit, setFieldValue]);

  const imageUrls = useMemo(() => parseImagesField(values.images), [values.images]);

  const syncImages = useCallback(
    (nextImages: string[]) => {
      void setFieldValue("images", nextImages.join("\n"));

      const currentThumb = values.thumbnail.trim();
      const thumbStillValid =
        currentThumb && nextImages.some((url) => sameImageUrl(url, currentThumb));
      void setFieldValue("thumbnail", thumbStillValid ? currentThumb : (nextImages[0] ?? ""));
    },
    [setFieldValue, values.thumbnail]
  );

  const handleRemoveImage = useCallback(
    (url: string) => {
      syncImages(parseImagesField(values.images).filter((item) => !sameImageUrl(item, url)));
    },
    [syncImages, values.images]
  );

  const handleUploadImages = useCallback(
    (uploaded: UploadedImage[]) => {
      const nextField = appendImagesToField(
        values.images,
        uploaded.map((item) => item.url)
      );
      syncImages(parseImagesField(nextField));
    },
    [syncImages, values.images]
  );

  const handleNameBlur: React.FocusEventHandler<HTMLInputElement> = (event) => {
    handleBlur(event);
    if (!isEdit && !values.slug.trim() && values.name.trim()) {
      void setFieldValue("slug", slugify(values.name));
    }
  };

  return (
    <div className="mx-auto w-full">
      <PageHeader
        title={isEdit ? "Edit Product" : "Add Product"}
        description="Enter product details"
      />

      <form id={PRODUCT_FORM_ID} onSubmit={handleSubmit} className="space-y-8">
        <FormSection id="identity" title="Identity">
          <div className={formGridClass}>
            <FormInput
              label="Name"
              name="name"
              value={values.name}
              placeholder="Product name"
              required
              error={errors.name}
              touched={touched.name}
              onChange={handleChange}
              onBlur={handleNameBlur}
            />
            <FormInput
              label="Slug"
              name="slug"
              value={values.slug}
              placeholder="product-slug"
              required
              error={errors.slug}
              touched={touched.slug}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormSelect
              label="Category"
              name="categoryId"
              value={values.categoryId}
              placeholder={categoriesLoading ? "Loading..." : "Select category"}
              required
              disabled={categoriesLoading}
              options={categoryOptions}
              error={errors.categoryId}
              touched={touched.categoryId}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormInput
              label="SKU"
              name="sku"
              value={values.sku}
              placeholder="Stock keeping unit"
              error={errors.sku}
              touched={touched.sku}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormInput
              label="Barcode"
              name="barcode"
              value={values.barcode}
              placeholder="Barcode"
              error={errors.barcode}
              touched={touched.barcode}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormInput
              label="Brand"
              name="brand"
              value={values.brand}
              placeholder="Brand name"
              error={errors.brand}
              touched={touched.brand}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormInput
              label="Tags"
              name="tags"
              value={values.tags}
              placeholder="tag-one, tag-two"
              error={errors.tags}
              touched={touched.tags}
              onChange={handleChange}
              onBlur={handleBlur}
            />
          </div>
        </FormSection>

        <FormSection id="description" title="Description">
          <div className="grid grid-cols-1 gap-6">
            <FormTextarea
              label="Short Desc"
              name="shortDescription"
              value={values.shortDescription}
              placeholder="Brief summary shown on product cards"
              rows={3}
              fullWidth
              error={errors.shortDescription}
              touched={touched.shortDescription}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormTextarea
              label="Description"
              name="description"
              value={values.description}
              placeholder="Full product description"
              rows={6}
              fullWidth
              error={errors.description}
              touched={touched.description}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormTextarea
              label="Details"
              name="details"
              value={values.details}
              placeholder={"One per line, as Label: Value\nEdition: Enterprise\nModules: HR, Finance"}
              rows={5}
              fullWidth
              error={errors.details}
              touched={touched.details}
              onChange={handleChange}
              onBlur={handleBlur}
            />
          </div>
        </FormSection>

        <FormSection id="pricing" title="Pricing">
          <div className={formGridClass}>
            <FormNumberInput
              label="Price"
              name="price"
              value={values.price}
              placeholder="0.00"
              required
              min={0}
              step={0.01}
              error={errors.price}
              touched={touched.price}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormNumberInput
              label="Compare At"
              name="compareAtPrice"
              value={values.compareAtPrice}
              placeholder="Original price"
              min={0}
              step={0.01}
              error={errors.compareAtPrice}
              touched={touched.compareAtPrice}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormNumberInput
              label="Cost Price"
              name="costPrice"
              value={values.costPrice}
              placeholder="Purchase cost"
              min={0}
              step={0.01}
              error={errors.costPrice}
              touched={touched.costPrice}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormNumberInput
              label="Tax %"
              name="taxPercent"
              value={values.taxPercent}
              placeholder="0"
              min={0}
              max={100}
              step={0.01}
              error={errors.taxPercent}
              touched={touched.taxPercent}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormInput
              label="Badge"
              name="badge"
              value={values.badge}
              placeholder="e.g. Sale"
              error={errors.badge}
              touched={touched.badge}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormInput
              label="Badge Color"
              name="badgeColor"
              value={values.badgeColor}
              placeholder="e.g. #E53935"
              error={errors.badgeColor}
              touched={touched.badgeColor}
              onChange={handleChange}
              onBlur={handleBlur}
            />
          </div>
        </FormSection>

        <FormSection id="inventory" title="Inventory">
          <div className={formGridClass}>
            <FormNumberInput
              label="Stock"
              name="stock"
              value={values.stock}
              placeholder="0"
              min={0}
              step={1}
              blockNegative
              error={errors.stock}
              touched={touched.stock}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormNumberInput
              label="Low Stock"
              name="lowStockAlert"
              value={values.lowStockAlert}
              placeholder="5"
              min={0}
              step={1}
              blockNegative
              error={errors.lowStockAlert}
              touched={touched.lowStockAlert}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormNumberInput
              label="Display Order (/shop)"
              name="displayOrder"
              value={values.displayOrder}
              placeholder="Not set"
              min={0}
              step={1}
              blockNegative
              error={errors.displayOrder}
              touched={touched.displayOrder}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormCheckbox
              label="Track Stock"
              name="trackInventory"
              checked={values.trackInventory}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormCheckbox
              label="Has Variants"
              name="hasVariants"
              checked={values.hasVariants}
              onChange={handleChange}
              onBlur={handleBlur}
            />
          </div>
        </FormSection>

        <FormSection id="media" title="Media">
          <div className="space-y-6">
            {isEdit && initialProduct ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="rounded-md bg-[#0a255d] px-3 py-2 text-sm font-semibold text-white"
                  onClick={() => setFinderOpen(true)}
                >
                  Find Images
                </button>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Search Google Images, URL, paste, or upload.
                </p>
              </div>
            ) : null}
            {!isEdit ? (
              <button
                type="button"
                className="rounded-md bg-[#0a255d] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                disabled={imageUrls.length >= MAX_PRODUCT_IMAGES}
                onClick={() => setSearchOpen(true)}
              >
                Search Images
              </button>
            ) : null}
            {searchOpen ? (
              <ProductImageSearchDialog
                initialQuery={values.name.trim()}
                onUploaded={handleUploadImages}
                onClose={() => setSearchOpen(false)}
              />
            ) : null}
            {finderOpen && initialProduct ? (
              <ProductImageFinderLoader
                product={initialProduct}
                filters={{ status: "all" }}
                onClose={() => {
                  setFinderOpen(false);
                  onImagesUpdated?.();
                }}
                onProductChange={() => onImagesUpdated?.()}
              />
            ) : null}
            <ImageUpload
              type="product"
              existingImages={imageUrls}
              onRemoveExisting={handleRemoveImage}
              onRemoveUploaded={handleRemoveImage}
              onUpload={handleUploadImages}
            />

            <div className={`${formGridClass} lg:grid-cols-2`}>
              <FormInput
                label="Thumbnail URL"
                name="thumbnail"
                value={values.thumbnail}
                placeholder="Auto-filled from first uploaded image"
                error={errors.thumbnail}
                touched={touched.thumbnail}
                onChange={handleChange}
                onBlur={handleBlur}
              />
              <FormTextarea
                label="Image URLs"
                name="images"
                value={values.images}
                placeholder="One image URL per line — filled automatically after upload"
                rows={4}
                error={errors.images}
                touched={touched.images}
                onChange={handleChange}
                onBlur={handleBlur}
              />
            </div>
          </div>
        </FormSection>

        <FormSection id="shipping" title="Shipping">
          <div className={formGridClass}>
            <FormCheckbox
              label="Free Ship"
              name="isFreeShipping"
              checked={values.isFreeShipping}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormNumberInput
              label="Weight (g)"
              name="weight"
              value={values.weight}
              placeholder="0"
              min={0}
              error={errors.weight}
              touched={touched.weight}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormNumberInput
              label="Length (cm)"
              name="length"
              value={values.length}
              placeholder="0"
              min={0}
              error={errors.length}
              touched={touched.length}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormNumberInput
              label="Width (cm)"
              name="width"
              value={values.width}
              placeholder="0"
              min={0}
              error={errors.width}
              touched={touched.width}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormNumberInput
              label="Height (cm)"
              name="height"
              value={values.height}
              placeholder="0"
              min={0}
              error={errors.height}
              touched={touched.height}
              onChange={handleChange}
              onBlur={handleBlur}
            />
          </div>
        </FormSection>

        <FormSection id="status" title="Status & Flags">
          <div className={formGridClass}>
            <FormSelect
              label="Status"
              name="status"
              value={values.status}
              required
              options={statusOptions}
              error={errors.status}
              touched={touched.status}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormCheckbox
              label="Featured"
              name="isFeatured"
              checked={values.isFeatured}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormCheckbox
              label="New"
              name="isNew"
              checked={values.isNew}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormCheckbox
              label="Best Seller"
              name="isBestSeller"
              checked={values.isBestSeller}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormCheckbox
              label="Digital"
              name="isDigital"
              checked={values.isDigital}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <FormCheckbox
              label="Quote only (no cart / buy now)"
              name="quoteOnly"
              checked={values.quoteOnly}
              onChange={handleChange}
              onBlur={handleBlur}
            />
          </div>
        </FormSection>
      </form>
    </div>
  );
}

export default React.memo(ProductForm);
