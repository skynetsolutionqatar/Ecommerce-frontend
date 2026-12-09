"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import CustomerAddressForm from "@/components/store/CustomerAddressForm";
import SavedAddressCard from "@/components/store/mobile/SavedAddressCard";
import { MobileSkeleton } from "@/components/store/mobile/MobileSkeletons";
import { useStore } from "@/components/StoreProvider";
import {
  useCustomerAddressMutations,
  useCustomerAddresses,
} from "@/hooks/useCustomerAddresses";
import { getApiErrorMessage } from "@/lib/api/errors";
import { confirmRemoval } from "@/lib/store/confirm-dialog";
import { sortAddressesDefaultFirst } from "@/lib/store/customer-address-checkout";
import { showError, showSuccess } from "@/lib/toast";
import { selectIsAuthenticated, useAuthStore } from "@/store/auth.store";
import type { CustomerAddress } from "@/types/customer.types";

type FormMode = "none" | "add" | "edit";

/** Mobile saved addresses — layout parity with ecommerce-mobile-app `account/addresses.tsx`. */
export default function MobileAccountAddressesScreen({
  defaultFullName = "",
  defaultPhone = "",
}: {
  defaultFullName?: string;
  defaultPhone?: string;
}) {
  const { setLoginOpen } = useStore();
  const isLoggedIn = useAuthStore(selectIsAuthenticated);
  const { data: addresses = [], isLoading, isError, error, refetch, isRefetching } =
    useCustomerAddresses();
  const { addAddress, updateAddress, deleteAddress, setDefaultAddress } =
    useCustomerAddressMutations();

  const [mode, setMode] = useState<FormMode>("none");
  const [editAddress, setEditAddress] = useState<CustomerAddress | null>(null);

  const sorted = useMemo(() => sortAddressesDefaultFirst(addresses), [addresses]);
  const hasDefault = useMemo(() => addresses.some((a) => a.isDefault), [addresses]);
  const showDefaultToggle = mode === "add" && !hasDefault;

  const closeForm = () => {
    setMode("none");
    setEditAddress(null);
  };

  if (!isLoggedIn) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="mobile-chrome-title text-base font-extrabold">Sign in required</p>
        <p className="mobile-chrome-muted mt-2 max-w-xs text-sm">
          Sign in to save addresses and autofill them at checkout.
        </p>
        <button
          type="button"
          onClick={() => setLoginOpen(true)}
          className="mobile-cart-cta mt-5 rounded-lg border-0 px-6 py-2.5 text-sm font-bold"
        >
          Sign in
        </button>
      </div>
    );
  }

  return (
    <div
      className="mobile-scroll-pane keyboard-safe-scroll min-h-0 flex-1 overflow-y-auto px-4 pt-3.5 pb-[calc(var(--mobile-tab-bar-footprint,88px)+16px)]"
    >
      <div className="flex flex-col gap-3">
        {mode === "none" ? (
          <button
            type="button"
            onClick={() => {
              setEditAddress(null);
              setMode("add");
            }}
            className="mobile-cart-cta flex h-11 w-full items-center justify-center gap-2 rounded-lg border-0 text-sm font-bold"
          >
            <Plus className="h-4 w-4" strokeWidth={2.2} />
            Add new address
          </button>
        ) : null}

        {mode !== "none" ? (
          <section className="mobile-glass-panel flex flex-col gap-3 rounded-xl p-4">
            <h2 className="mobile-chrome-title text-base font-extrabold">
              {mode === "edit" ? "Edit address" : "New address"}
            </h2>
            <CustomerAddressForm
              key={editAddress?._id ?? "new"}
              initial={editAddress}
              defaultFullName={defaultFullName}
              defaultPhone={defaultPhone}
              showDefaultToggle={showDefaultToggle}
              submitLabel={mode === "edit" ? "Update address" : "Save address"}
              onCancel={closeForm}
              onSubmit={async (payload) => {
                try {
                  if (mode === "edit" && editAddress?._id) {
                    await updateAddress.mutateAsync({ addressId: editAddress._id, payload });
                    showSuccess("Address updated");
                  } else {
                    await addAddress.mutateAsync(payload);
                    showSuccess("Address added");
                  }
                  closeForm();
                } catch (err) {
                  showError(getApiErrorMessage(err, "Could not save address"));
                }
              }}
            />
          </section>
        ) : null}

        {isLoading && !addresses.length ? (
          <div className="flex flex-col gap-3">
            <MobileSkeleton className="h-[140px] w-full rounded-xl" />
            <MobileSkeleton className="h-[140px] w-full rounded-xl" />
          </div>
        ) : null}

        {isError ? (
          <div className="mobile-glass-panel rounded-xl p-6 text-center">
            <p className="mobile-chrome-title text-sm font-extrabold">Could not load addresses</p>
            <p className="mobile-chrome-muted mt-2 text-xs">
              {getApiErrorMessage(error, "Check your connection and try again.")}
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mobile-chrome-accent mt-4 border-0 bg-transparent text-sm font-extrabold"
            >
              Retry
            </button>
          </div>
        ) : null}

        {!isLoading && !isError && sorted.length === 0 && mode === "none" ? (
          <div className="mobile-glass-panel rounded-xl p-6 text-center">
            <p className="mobile-chrome-title text-sm font-extrabold">No saved addresses</p>
            <p className="mobile-chrome-muted mt-2 text-xs">Add an address to autofill it when you check out.</p>
            <button
              type="button"
              onClick={() => setMode("add")}
              className="mobile-chrome-accent mt-4 border-0 bg-transparent text-sm font-extrabold"
            >
              Add address
            </button>
          </div>
        ) : null}

        {sorted.map((address) => (
          <SavedAddressCard
            key={address._id ?? `${address.fullName}-${address.line1}`}
            address={address}
            onEdit={() => {
              setEditAddress(address);
              setMode("edit");
            }}
            onSetDefault={
              address._id && !address.isDefault
                ? () => {
                    void setDefaultAddress.mutateAsync(address._id!).then(() =>
                      showSuccess("Default address updated")
                    );
                  }
                : undefined
            }
            onRemove={
              address._id
                ? () => {
                    confirmRemoval({
                      tone: "destructive",
                      title: "Remove address?",
                      message: "This address will be deleted from your account.",
                      confirmLabel: "Remove",
                      onConfirm: () => {
                        void deleteAddress
                          .mutateAsync(address._id!)
                          .then(() => showSuccess("Address removed"))
                          .catch((err) =>
                            showError(getApiErrorMessage(err, "Could not remove this address."))
                          );
                      },
                    });
                  }
                : undefined
            }
          />
        ))}

        {isRefetching && sorted.length > 0 ? (
          <p className="mobile-chrome-muted text-center text-xs">Refreshing…</p>
        ) : null}
      </div>
    </div>
  );
}