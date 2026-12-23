import { STORAGE_KEYS } from "@/lib/Constant";
import type { CheckoutFormData } from "@/components/CheckoutPage";
import { DEFAULT_COUNTRY_ID, PIN_LOCATION_REQUIRED } from "@/types/location.types";
import type { LocationValidationResult } from "@/types/location.types";

const EMPTY_FORM: CheckoutFormData = {
  fullName: "",
  email: "",
  phone: "",
  line1: "",
  countryId: DEFAULT_COUNTRY_ID,
  districtId: "",
  areaId: "",
  locationMode: "list",
  mapLat: null,
  mapLng: null,
};

export interface PersistedDeliveryStatus {
  deliverable: boolean;
  message: string;
  districtId: string;
  areaId: string;
  districtName: string;
  areaName: string;
  distanceKm?: number | null;
  deliveryCharge?: number | null;
}

type CheckoutStoragePayload = CheckoutFormData & {
  checkoutStep?: number;
  locationQuery?: string;
  deliveryStatus?: PersistedDeliveryStatus | null;
  savedAddressId?: string | null;
};

function readPayload(): CheckoutStoragePayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CHECKOUT_ADDRESS);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CheckoutStoragePayload>;
    if (!parsed || typeof parsed !== "object") return null;
    return {
      fullName: parsed.fullName ?? "",
      email: parsed.email ?? "",
      phone: parsed.phone ?? "",
      line1: parsed.line1 ?? "",
      landmark: parsed.landmark ?? "",
      alternatePhone: parsed.alternatePhone ?? "",
      countryId: parsed.countryId ?? DEFAULT_COUNTRY_ID,
      districtId: parsed.districtId ?? "",
      areaId: parsed.areaId ?? "",
      locationMode: parsed.locationMode ?? "list",
      mapLat: parsed.mapLat ?? null,
      mapLng: parsed.mapLng ?? null,
      districtName: parsed.districtName ?? "",
      areaName: parsed.areaName ?? "",
      checkoutStep: parsed.checkoutStep,
      locationQuery: parsed.locationQuery ?? "",
      deliveryStatus: parsed.deliveryStatus ?? null,
      savedAddressId: parsed.savedAddressId ?? null,
    };
  } catch {
    return null;
  }
}

function writePayload(payload: CheckoutStoragePayload): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEYS.CHECKOUT_ADDRESS, JSON.stringify(payload));
}

function formFromPayload(payload: CheckoutStoragePayload): CheckoutFormData {
  return {
    fullName: payload.fullName,
    email: payload.email,
    phone: payload.phone,
    line1: payload.line1,
    landmark: payload.landmark ?? "",
    alternatePhone: payload.alternatePhone ?? "",
    countryId: payload.countryId,
    districtId: payload.districtId,
    areaId: payload.areaId,
    locationMode: payload.locationMode,
    mapLat: payload.mapLat,
    mapLng: payload.mapLng,
    districtName: payload.districtName,
    areaName: payload.areaName,
  };
}

export function loadCheckoutAddress(): CheckoutFormData | null {
  const payload = readPayload();
  if (!payload) return null;
  return formFromPayload(payload);
}

export function loadCheckoutProgress(): {
  form: CheckoutFormData;
  step: number;
  locationQuery: string;
  deliveryStatus: PersistedDeliveryStatus | null;
  savedAddressId: string | null;
} | null {
  const payload = readPayload();
  if (!payload) return null;
  const step = payload.checkoutStep;
  return {
    form: formFromPayload(payload),
    step: typeof step === "number" && step >= 1 && step <= 3 ? step : 1,
    locationQuery: payload.locationQuery ?? "",
    deliveryStatus: payload.deliveryStatus ?? null,
    savedAddressId: payload.savedAddressId ?? null,
  };
}

export function saveCheckoutAddress(form: CheckoutFormData): void {
  const existing = readPayload();
  writePayload({
    ...(existing ?? EMPTY_FORM),
    ...form,
    checkoutStep: existing?.checkoutStep,
    locationQuery: existing?.locationQuery,
    deliveryStatus: existing?.deliveryStatus,
  });
}

export function saveCheckoutProgress(input: {
  form: CheckoutFormData;
  step: number;
  locationQuery: string;
  deliveryStatus: PersistedDeliveryStatus | null;
  savedAddressId?: string | null;
}): void {
  writePayload({
    ...input.form,
    checkoutStep: input.step,
    locationQuery: input.locationQuery,
    deliveryStatus: input.deliveryStatus,
    savedAddressId: input.savedAddressId ?? null,
  });
}

export type DeliverySelection = Pick<
  CheckoutFormData,
  | "countryId"
  | "districtId"
  | "areaId"
  | "locationMode"
  | "mapLat"
  | "mapLng"
  | "districtName"
  | "areaName"
>;

/** Persist verified delivery area from product page (or map) into checkout cache. */
export function saveDeliverySelection(selection: DeliverySelection): void {
  const existing = readPayload() ?? { ...EMPTY_FORM };
  writePayload({
    ...existing,
    countryId: selection.countryId,
    districtId: selection.districtId,
    areaId: selection.areaId,
    locationMode: "list",
    mapLat: selection.mapLat ?? null,
    mapLng: selection.mapLng ?? null,
    districtName: selection.districtName ?? "",
    areaName: selection.areaName ?? "",
  });
}

/** Clear cached delivery location (keeps contact / street address fields). */
export function clearDeliverySelection(): void {
  if (typeof window === "undefined") return;
  const existing = readPayload();
  if (!existing) return;
  writePayload({
    ...existing,
    districtId: "",
    areaId: "",
    locationMode: "list",
    mapLat: null,
    mapLng: null,
    districtName: "",
    areaName: "",
    locationQuery: "",
    deliveryStatus: null,
  });
}

/** A delivery selection counts only with a map pin: orders store the pin, never an area guess. */
export function hasVerifiedDeliverySelection(
  cached: Pick<CheckoutFormData, "districtId" | "areaId" | "mapLat" | "mapLng">
): boolean {
  return cached.mapLat != null && cached.mapLng != null;
}

type PinFields = Pick<CheckoutFormData, "districtId" | "areaId" | "mapLat" | "mapLng">;

/**
 * A cached status from before pins were required can say "deliverable" with no pin.
 * Restore it as the pin prompt so checkout explains why Continue is disabled.
 */
export function restoredDeliveryStatus<S extends { deliverable: boolean; message: string }>(
  form: PinFields,
  status: S | null
): S | null {
  if (!status || hasVerifiedDeliverySelection(form)) return status;
  return { ...status, deliverable: false, message: PIN_LOCATION_REQUIRED };
}

/** A saved selection is verified only with a pin the backend did not reject. */
export function isSavedDeliveryVerified(progress: {
  form: PinFields;
  deliveryStatus: { deliverable: boolean } | null;
}): boolean {
  return hasVerifiedDeliverySelection(progress.form) && progress.deliveryStatus?.deliverable !== false;
}

/** Saved delivery area from product/cart sheet or checkout — do not re-prompt when true. */
export function hasSavedDeliveryArea(): boolean {
  const progress = loadCheckoutProgress();
  return progress ? isSavedDeliveryVerified(progress) : false;
}

function formatSavedAreaLabel(form: CheckoutFormData, locationQuery?: string): string {
  const fromQuery = locationQuery?.trim();
  if (fromQuery) return fromQuery;
  const area = form.areaName?.trim();
  const district = form.districtName?.trim();
  if (area && district) return `${area}, ${district}`;
  return area ?? "";
}

/** Initial state for {@link DeliveryCheckPanel} from checkout cache. */
export function readDeliveryAreaPanelSnapshot(): {
  query: string;
  mapLat: number | null;
  mapLng: number | null;
  deliverable: boolean | null;
  message: string | null;
} {
  const progress = loadCheckoutProgress();
  if (!progress) {
    return { query: "", mapLat: null, mapLng: null, deliverable: null, message: null };
  }
  const { form, deliveryStatus, locationQuery } = progress;
  const query = formatSavedAreaLabel(form, locationQuery);
  const status = restoredDeliveryStatus(form, deliveryStatus);
  const verified = hasVerifiedDeliverySelection(form);
  return {
    query,
    mapLat: form.mapLat ?? null,
    mapLng: form.mapLng ?? null,
    deliverable: status?.deliverable ?? (verified ? true : null),
    message: status?.message ?? null,
  };
}

/** Persist a successful delivery check from the mobile sheet / product panel. */
export function persistDeliveryCheckResult(
  result: LocationValidationResult,
  coords?: { lat: number | null; lng: number | null }
): boolean {
  const area = result.area;
  const district = result.district;
  if (!result.deliverable || !area || !district) return false;

  const existing = readPayload() ?? { ...EMPTY_FORM };
  const lat = coords?.lat ?? result.lat ?? existing.mapLat ?? null;
  const lng = coords?.lng ?? result.lng ?? existing.mapLng ?? null;
  const locationQuery = `${area.name}, ${district.name}`;
  const chargeKnown = typeof result.deliveryCharge === "number";

  const deliveryStatus: PersistedDeliveryStatus = {
    deliverable: chargeKnown ? true : false,
    message: result.message,
    districtId: district._id,
    areaId: area._id,
    districtName: district.name,
    areaName: area.name,
    distanceKm: result.distanceKm ?? null,
    deliveryCharge: chargeKnown ? result.deliveryCharge : null,
  };

  writePayload({
    ...existing,
    countryId: existing.countryId || DEFAULT_COUNTRY_ID,
    districtId: district._id,
    areaId: area._id,
    districtName: district.name,
    areaName: area.name,
    locationMode: lat != null && lng != null ? "map" : "list",
    mapLat: lat,
    mapLng: lng,
    locationQuery,
    deliveryStatus,
  });

  return true;
}

/** Remove all cached checkout/address data (call on logout). */
export function clearCheckoutAddress(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEYS.CHECKOUT_ADDRESS);
  } catch {
    // ignore storage errors
  }
}
