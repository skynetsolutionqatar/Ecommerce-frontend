import type { CheckoutFormData } from "@/components/CheckoutPage";
import { formatAreaSearchLabel } from "@/lib/store/location-label";
import { DEFAULT_COUNTRY_ID } from "@/types/location.types";
import type { CustomerAddress } from "@/types/customer.types";
import { normalizeRegisterPhone, sanitizeQatarPhoneInput } from "@/lib/utils";

const META_SEP = "::";

export type SavedAddressDeliveryMeta = {
  areaId: string;
  districtId: string;
  mapLat: number | null;
  mapLng: number | null;
};

/** Persist delivery ids/coords in existing address fields (no API shape change). */
export function encodeAddressDeliveryMeta(meta: SavedAddressDeliveryMeta): {
  state: string;
  zipCode: string;
} {
  const lat = meta.mapLat ?? "";
  const lng = meta.mapLng ?? "";
  return {
    state: meta.districtId,
    zipCode: [meta.areaId, lat, lng].join(META_SEP),
  };
}

export function decodeAddressDeliveryMeta(address: CustomerAddress): SavedAddressDeliveryMeta {
  const districtId = address.state?.trim() ?? "";
  const parts = (address.zipCode ?? "").split(META_SEP);
  const areaId = parts[0]?.trim() ?? "";
  const lat = parts[1] !== undefined && parts[1] !== "" ? Number(parts[1]) : null;
  const lng = parts[2] !== undefined && parts[2] !== "" ? Number(parts[2]) : null;
  return {
    areaId,
    districtId,
    mapLat: Number.isFinite(lat) ? lat : null,
    mapLng: Number.isFinite(lng) ? lng : null,
  };
}

/** "+97433..." (saved) -> "33..." (8-digit local input). */
function checkoutPhoneFromSaved(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("974") && digits.length >= 11
    ? sanitizeQatarPhoneInput(digits.slice(3))
    : sanitizeQatarPhoneInput(digits);
}

export function customerAddressToCheckoutPatch(
  address: CustomerAddress,
  contactEmail: string
): Pick<
  CheckoutFormData,
  | "fullName"
  | "email"
  | "phone"
  | "line1"
  | "landmark"
  | "alternatePhone"
  | "countryId"
  | "districtId"
  | "areaId"
  | "mapLat"
  | "mapLng"
  | "districtName"
  | "areaName"
  | "locationMode"
> & { locationQuery: string } {
  const meta = decodeAddressDeliveryMeta(address);
  const districtName = address.city?.trim() ?? "";
  const areaName = address.line2?.trim() ?? "";
  const locationQuery =
    areaName && districtName
      ? formatAreaSearchLabel({ name: areaName, districtName })
      : districtName || areaName;

  const localPhone = checkoutPhoneFromSaved(address.phone);

  return {
    fullName: address.fullName,
    email: contactEmail,
    phone: localPhone,
    line1: address.line1,
    landmark: address.landmark ?? "",
    alternatePhone: address.alternatePhone
      ? checkoutPhoneFromSaved(address.alternatePhone)
      : "",
    countryId: DEFAULT_COUNTRY_ID,
    districtId: meta.districtId,
    areaId: meta.areaId,
    mapLat: meta.mapLat,
    mapLng: meta.mapLng,
    districtName,
    areaName,
    locationMode: meta.mapLat != null && meta.mapLng != null ? "map" : "list",
    locationQuery,
  };
}

export function buildCustomerAddressPayload(input: {
  label: "Home" | "Work" | "Other";
  fullName: string;
  phone: string;
  line1: string;
  landmark?: string;
  alternatePhone?: string;
  districtName: string;
  areaName: string;
  districtId: string;
  areaId: string;
  mapLat: number | null;
  mapLng: number | null;
  countryName: string;
  isDefault?: boolean;
}): Omit<CustomerAddress, "_id"> {
  const meta = encodeAddressDeliveryMeta({
    areaId: input.areaId,
    districtId: input.districtId,
    mapLat: input.mapLat,
    mapLng: input.mapLng,
  });

  return {
    label: input.label,
    fullName: input.fullName.trim(),
    phone: normalizeRegisterPhone(input.phone),
    line1: input.line1.trim(),
    landmark: input.landmark?.trim() ?? "",
    alternatePhone: input.alternatePhone?.trim()
      ? normalizeRegisterPhone(input.alternatePhone)
      : "",
    line2: input.areaName.trim(),
    city: input.districtName.trim(),
    state: meta.state,
    country: input.countryName.trim() || "Qatar",
    zipCode: meta.zipCode,
    isDefault: input.isDefault,
  };
}

const OBJECT_ID_RE = /^[a-f0-9]{24}$/i;

function isDeliveryMetaToken(value: string | undefined): boolean {
  const raw = value?.trim() ?? "";
  if (!raw) return false;
  return OBJECT_ID_RE.test(raw) || raw.includes("::");
}

/** Compact single-line summary — same fields as ecommerce-mobile-app `SavedAddressCard`. */
export function formatCustomerAddressLines(address: CustomerAddress): string {
  const parts = [
    address.line1?.trim(),
    address.landmark?.trim() ? `Landmark: ${address.landmark.trim()}` : null,
    isDeliveryMetaToken(address.line2) ? null : address.line2?.trim(),
    isDeliveryMetaToken(address.city) ? null : address.city?.trim(),
    // With delivery metadata, `state` holds the district id, not something to show.
    address.zipCode?.includes(META_SEP) || OBJECT_ID_RE.test(address.state ?? "")
      ? null
      : address.state?.trim(),
    address.country?.trim(),
  ].filter(Boolean);
  return parts.join(", ");
}

export function sortAddressesDefaultFirst(addresses: CustomerAddress[]): CustomerAddress[] {
  return [...addresses].sort((a, b) => {
    if (a.isDefault && !b.isDefault) return -1;
    if (!a.isDefault && b.isDefault) return 1;
    return 0;
  });
}

/** True when a saved address matches the current checkout delivery fields. */
export function checkoutFormMatchesAddress(
  address: CustomerAddress,
  form: Pick<
    CheckoutFormData,
    "line1" | "fullName" | "phone" | "areaId" | "districtId" | "mapLat" | "mapLng"
  >
): boolean {
  const meta = decodeAddressDeliveryMeta(address);
  const lineMatch =
    address.line1.trim().toLowerCase() === form.line1.trim().toLowerCase();
  if (!lineMatch) return false;

  if (form.areaId && meta.areaId && form.areaId === meta.areaId) return true;
  if (form.districtId && meta.districtId && form.districtId === meta.districtId) {
    return true;
  }
  if (
    form.mapLat != null &&
    form.mapLng != null &&
    meta.mapLat != null &&
    meta.mapLng != null &&
    Math.abs(form.mapLat - meta.mapLat) < 0.0001 &&
    Math.abs(form.mapLng - meta.mapLng) < 0.0001
  ) {
    return true;
  }

  const phoneDigits = (value: string) => value.replace(/\D/g, "");
  return (
    phoneDigits(address.phone) === phoneDigits(normalizeRegisterPhone(form.phone)) &&
    address.fullName.trim().toLowerCase() === form.fullName.trim().toLowerCase()
  );
}

export function findMatchingCustomerAddress(
  addresses: CustomerAddress[],
  form: Pick<
    CheckoutFormData,
    "line1" | "fullName" | "phone" | "areaId" | "districtId" | "mapLat" | "mapLng"
  >
): CustomerAddress | undefined {
  return addresses.find((address) => checkoutFormMatchesAddress(address, form));
}
