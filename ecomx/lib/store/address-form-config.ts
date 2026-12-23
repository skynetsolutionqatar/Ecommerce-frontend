import { isValidQatarPhone, sanitizeQatarPhoneInput } from "@/lib/utils";

/**
 * Address detail fields shown under the delivery location (Flipkart-style:
 * one "Address (Area and Street)" box, then optional Landmark and Alternate
 * Phone). Forms render from this list, so labels, limits and required flags
 * change here only. `maxLength` values mirror the backend validation.
 */
export type AddressDetailKey = "line1" | "landmark" | "alternatePhone";
export type AddressDetailValues = Record<AddressDetailKey, string>;
export type AddressDetailErrors = Partial<Record<AddressDetailKey, string>>;

export interface AddressDetailField {
  key: AddressDetailKey;
  label: string;
  placeholder: string;
  input: "text" | "textarea" | "qatarPhone";
  required?: boolean;
  minLength?: number;
  maxLength: number;
  rows?: number;
  /** 2 = full row, 1 = half row on wider screens. */
  span: 1 | 2;
  requiredMessage?: string;
}

export const ADDRESS_DETAIL_FIELDS: readonly AddressDetailField[] = [
  {
    key: "line1",
    label: "Address (Area and Street)",
    placeholder: "Building / house no., street, area",
    input: "textarea",
    required: true,
    minLength: 5,
    maxLength: 200,
    rows: 3,
    span: 2,
    requiredMessage: "Address is required",
  },
  {
    key: "landmark",
    label: "Landmark (Optional)",
    placeholder: "E.g. near a mall or building",
    input: "text",
    maxLength: 100,
    span: 1,
  },
  {
    key: "alternatePhone",
    label: "Alternate Phone (Optional)",
    placeholder: "Alternate phone number",
    input: "qatarPhone",
    maxLength: 8,
    span: 1,
  },
];

export const EMPTY_ADDRESS_DETAILS: AddressDetailValues = {
  line1: "",
  landmark: "",
  alternatePhone: "",
};

export function sanitizeAddressDetail(field: AddressDetailField, value: string): string {
  if (field.input === "qatarPhone") return sanitizeQatarPhoneInput(value);
  return value.slice(0, field.maxLength);
}

/** Per-field error messages; empty object when valid. */
export function validateAddressDetails(values: AddressDetailValues): AddressDetailErrors {
  const errors: AddressDetailErrors = {};
  for (const field of ADDRESS_DETAIL_FIELDS) {
    const value = (values[field.key] ?? "").trim();
    if (!value) {
      if (field.required) errors[field.key] = field.requiredMessage ?? `${field.label} is required`;
      continue;
    }
    if (field.minLength && value.length < field.minLength) {
      errors[field.key] = `${field.label} must be at least ${field.minLength} characters`;
    } else if (field.input === "qatarPhone" && !isValidQatarPhone(value)) {
      errors[field.key] = "Enter a valid 8-digit Qatar mobile";
    }
  }
  return errors;
}
