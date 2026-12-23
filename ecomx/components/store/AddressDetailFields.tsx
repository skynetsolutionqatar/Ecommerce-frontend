"use client";

import { useId } from "react";
import {
  ADDRESS_DETAIL_FIELDS,
  sanitizeAddressDetail,
  type AddressDetailErrors,
  type AddressDetailKey,
  type AddressDetailValues,
} from "@/lib/store/address-form-config";

interface AddressDetailFieldsProps {
  values: AddressDetailValues;
  errors?: AddressDetailErrors;
  onChange: (key: AddressDetailKey, value: string) => void;
  /** Host form's input / label classes, so each form keeps its own look. */
  inputClassName: (hasError: boolean) => string;
  labelClassName: string;
}

/** Renders ADDRESS_DETAIL_FIELDS; shared by account form and both checkouts. */
export default function AddressDetailFields({
  values,
  errors = {},
  onChange,
  inputClassName,
  labelClassName,
}: AddressDetailFieldsProps) {
  const id = useId();

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {ADDRESS_DETAIL_FIELDS.map((field) => {
        const fieldId = `${id}-${field.key}`;
        const error = errors[field.key];
        const value = values[field.key] ?? "";
        const handle = (raw: string) => onChange(field.key, sanitizeAddressDetail(field, raw));
        return (
          <div key={field.key} className={field.span === 2 ? "sm:col-span-2" : undefined}>
            <label htmlFor={fieldId} className={labelClassName}>
              {field.label}
              {field.required ? <span className="text-red-500"> *</span> : null}
            </label>
            {field.input === "textarea" ? (
              <textarea
                id={fieldId}
                rows={field.rows ?? 3}
                maxLength={field.maxLength}
                value={value}
                placeholder={field.placeholder}
                onChange={(e) => handle(e.target.value)}
                className={`${inputClassName(!!error)} resize-none`}
              />
            ) : field.input === "qatarPhone" ? (
              <div
                className={`flex overflow-hidden rounded-lg border bg-white ${
                  error ? "border-red-400" : "border-gray-200"
                }`}
              >
                <span className="flex items-center border-r border-gray-200 bg-gray-50 px-3 text-sm font-semibold text-gray-700">
                  +974
                </span>
                <input
                  id={fieldId}
                  type="tel"
                  inputMode="numeric"
                  maxLength={field.maxLength}
                  value={value}
                  placeholder={field.placeholder}
                  onChange={(e) => handle(e.target.value)}
                  className="w-full min-w-0 border-0 bg-transparent px-3 py-2.5 text-sm text-gray-900 outline-none"
                />
              </div>
            ) : (
              <input
                id={fieldId}
                maxLength={field.maxLength}
                value={value}
                placeholder={field.placeholder}
                onChange={(e) => handle(e.target.value)}
                className={inputClassName(!!error)}
              />
            )}
            {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
          </div>
        );
      })}
    </div>
  );
}
