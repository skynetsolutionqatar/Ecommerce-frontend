"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import MobileAccountTab from "@/components/store/mobile/MobileAccountTab";
import MobileAccountAddressesScreen from "@/components/store/mobile/MobileAccountAddressesScreen";
import MobileStackHeader from "@/components/store/mobile/MobileStackHeader";
import { MOBILE_SAFE_TOP, shouldHideHeaderOnAccount } from "@/lib/store/mobile-chrome";
import { ROUTES } from "@/lib/routes";
import { useState } from "react";
import * as Icons from "@/components/Icons";
import AccountChangePasswordSection from "@/components/store/AccountChangePasswordSection";
import CustomerAddressForm from "@/components/store/CustomerAddressForm";
import StoreAccountLayout from "@/components/store/StoreAccountNav";
import { useStore } from "@/components/StoreProvider";
import { customerApi } from "@/lib/api/customer.api";
import { Colors, tw } from "@/lib/theme";
import { formatCustomerAddressLines } from "@/lib/store/customer-address-checkout";
import {
  CUSTOMER_PROFILE_KEY,
  useCustomerAddressMutations,
  useCustomerAddresses,
} from "@/hooks/useCustomerAddresses";
import { showError, showSuccess } from "@/lib/toast";
import { getApiErrorMessage } from "@/lib/api/errors";
import {
  sanitizeQatarPhoneInput,
  isValidQatarPhone,
  normalizeRegisterPhone,
} from "@/lib/utils";
import { selectIsAuthenticated, useAuthStore } from "@/store/auth.store";
import { accountContactLabel, isPhoneOnlyAccountEmail } from "@/lib/auth-utils";
import type { CustomerAddress } from "@/types/customer.types";
import type { AuthUser } from "@/types/auth.types";
import OrderPushSettingsPanel from "@/components/store/OrderPushSettingsPanel";

type AccountSection = "profile" | "addresses" | "password" | "notifications";

function resolveAccountSection(sectionParam: string | null): AccountSection {
  if (sectionParam === "addresses") return "addresses";
  if (sectionParam === "password") return "password";
  if (sectionParam === "notifications") return "notifications";
  return "profile";
}

export default function AccountPageClient() {
  const router = useRouter();
  const pathname = usePathname() ?? "/account";
  const searchParams = useSearchParams();
  const accountAppChrome = shouldHideHeaderOnAccount(pathname);
  const accountTopPad = accountAppChrome ? `${MOBILE_SAFE_TOP} lg:pt-[var(--page-top)]` : tw.pageTopOffset;
  const queryClient = useQueryClient();
  const { setLoginOpen, openRegisterPage, wishlist, logout, setWishlistOpen } = useStore();
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isLoggedIn = useAuthStore(selectIsAuthenticated);
  const setUser = useAuthStore((s) => s.setUser);
  const authUser = useAuthStore((s) => s.user);

  const activeSection = resolveAccountSection(searchParams.get("section"));
  const isAccountHub = searchParams.get("section") == null;
  const wishlistCount = wishlist.length;

  const { data: customer, isLoading: profileLoading } = useQuery({
    queryKey: CUSTOMER_PROFILE_KEY,
    queryFn: async () => {
      const res = await customerApi.getProfile();
      return res.data.customer;
    },
    enabled: isHydrated && isLoggedIn,
  });

  const { data: addresses = [], isLoading: addressesLoading } = useCustomerAddresses();
  const { addAddress, updateAddress, deleteAddress, setDefaultAddress } =
    useCustomerAddressMutations();

  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);

  const [addressFormMode, setAddressFormMode] = useState<"none" | "add" | "edit">("none");
  const [editAddress, setEditAddress] = useState<CustomerAddress | null>(null);

  if (!isHydrated && !isAccountHub) {
    return <p className={`${accountTopPad} py-16 text-center text-sm text-muted`}>Loading...</p>;
  }

  if (!isLoggedIn && !isAccountHub) {
    return (
      <div className={`${accountTopPad} mx-auto max-w-lg px-4 py-16 text-center`}>
        <p className="mb-4 text-sm text-muted">Sign in to view your account.</p>
        <button type="button" onClick={() => setLoginOpen(true)} className={tw.btnPrimary}>
          Sign In
        </button>
      </div>
    );
  }

  if (!isLoggedIn && isAccountHub) {
    return (
      <>
        <MobileAccountTab
          user={authUser}
          wishlistCount={wishlistCount}
          onLoginOpen={() => setLoginOpen(true)}
          onRegisterOpen={openRegisterPage}
          onLogout={logout}
          onWishlistOpen={() => setWishlistOpen(true)}
        />
        <div className={`${tw.pageTopOffset} hidden min-h-[50vh] items-center justify-center lg:flex`}>
          <div className="mx-auto max-w-lg px-4 text-center">
            <p className="mb-4 text-sm text-muted">Sign in to view your account.</p>
            <button type="button" onClick={() => setLoginOpen(true)} className={tw.btnPrimary}>
              Sign In
            </button>
          </div>
        </div>
      </>
    );
  }

  // Phone/WhatsApp sign-ups have no email; they may add one (existing emails stay read-only).
  const canAddEmail = isPhoneOnlyAccountEmail(customer?.email);

  const startProfileEdit = () => {
    setProfileName(customer?.name ?? "");
    setProfileEmail("");
    const digits = (customer?.phone ?? "").replace(/\D/g, "");
    setProfilePhone(
      digits.startsWith("974") && digits.length >= 11
        ? sanitizeQatarPhoneInput(digits.slice(3))
        : sanitizeQatarPhoneInput(digits)
    );
    setEditingProfile(true);
  };

  const saveProfile = async () => {
    if (!profileName.trim()) {
      showError("Name is required");
      return;
    }
    const emailToAdd = canAddEmail ? profileEmail.trim().toLowerCase() : "";
    if (emailToAdd && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailToAdd)) {
      showError("Enter a valid email address");
      return;
    }
    if (profilePhone.trim() && !isValidQatarPhone(profilePhone)) {
      showError("Enter a valid 8-digit Qatar mobile number");
      return;
    }
    setProfileSaving(true);
    try {
      const res = await customerApi.updateProfile({
        name: profileName.trim(),
        phone: profilePhone.trim() ? normalizeRegisterPhone(profilePhone) : "",
        ...(emailToAdd ? { email: emailToAdd } : {}),
      });
      const updated = res.data.customer;
      void queryClient.invalidateQueries({ queryKey: CUSTOMER_PROFILE_KEY });
      if (authUser) {
        const next: AuthUser = {
          ...authUser,
          name: updated.name,
          email: updated.email ?? authUser.email,
          phone: updated.phone,
          avatar: updated.avatar,
        };
        setUser(next);
      }
      showSuccess("Profile updated");
      setEditingProfile(false);
    } catch (err) {
      showError(getApiErrorMessage(err, "Could not update profile"));
    } finally {
      setProfileSaving(false);
    }
  };

  const navActive: AccountSection = activeSection;
  const mobileSectionTitle =
    activeSection === "addresses"
      ? "Saved addresses"
      : activeSection === "password"
        ? "Password"
        : activeSection === "notifications"
          ? "Notifications"
          : "Profile";
  const mobileAddressesScreen = !isAccountHub && activeSection === "addresses";
  const mobileSectionSubtitle =
    mobileAddressesScreen && addresses.length > 0 ? `${addresses.length} saved` : undefined;

  return (
    <>
      {isAccountHub ? (
        <MobileAccountTab
          user={authUser}
          wishlistCount={wishlistCount}
          onLoginOpen={() => setLoginOpen(true)}
          onRegisterOpen={openRegisterPage}
          onLogout={logout}
          onWishlistOpen={() => setWishlistOpen(true)}
        />
      ) : null}
      {!isAccountHub ? (
        <div
          className={`md:hidden ${mobileAddressesScreen ? "flex h-full min-h-0 flex-1 flex-col overflow-hidden" : ""}`}
        >
          <MobileStackHeader
            onBack={() => router.push(ROUTES.account)}
            onHome={() => router.push(ROUTES.home)}
            title={mobileSectionTitle}
            subtitle={mobileSectionSubtitle}
          />
          {mobileAddressesScreen ? (
            <MobileAccountAddressesScreen
              defaultFullName={customer?.name ?? authUser?.name ?? ""}
              defaultPhone={customer?.phone ?? authUser?.phone ?? ""}
            />
          ) : null}
        </div>
      ) : null}
      <div
        className={`${accountTopPad} mobile-canvas-bg min-h-screen pb-16 ${
          isAccountHub ? "hidden lg:block" : mobileAddressesScreen ? "hidden md:block" : "max-md:pt-0"
        }`}
      >
      <div className="mx-auto max-w-[1200px] px-4 pt-2 sm:px-6">
        <button
          type="button"
          onClick={() => router.push(ROUTES.account)}
          className={`${tw.storeBackLink} mb-4 max-md:!hidden`}
        >
          <Icons.ChevronLeft /> Back
        </button>

        <StoreAccountLayout
          active={navActive}
          userName={customer?.name || authUser?.name || "User"}
          userEmail={accountContactLabel(
            customer?.email ?? authUser?.email,
            customer?.phone ?? authUser?.phone
          )}
          avatarUrl={customer?.avatar ?? authUser?.avatar}
        >
            {activeSection === "notifications" ? (
              <div className="rounded-sm border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-100 px-4 py-3 sm:px-5 sm:py-4">
                  <h1 className="text-base font-semibold text-gray-900 sm:text-lg">Notifications</h1>
                  <p className="mt-1 text-xs text-gray-500">Manage order alerts on this device.</p>
                </div>
                <OrderPushSettingsPanel />
              </div>
            ) : null}

            {activeSection === "profile" ? (
              <div className="rounded-sm border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-100 px-4 py-3 sm:px-5 sm:py-4">
                  <h1 className="text-base font-semibold text-gray-900 sm:text-lg">Profile Information</h1>
                </div>
                {profileLoading || !customer ? (
                  <p className="px-5 py-8 text-sm text-gray-500">Loading profile...</p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    <section className="px-4 py-4 sm:px-5 sm:py-5">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-sm font-semibold text-gray-900">Personal Information</h2>
                        {!editingProfile ? (
                          <button
                            type="button"
                            onClick={startProfileEdit}
                            className="text-sm font-semibold"
                            style={{ color: Colors.base_color }}
                          >
                            Edit
                          </button>
                        ) : null}
                      </div>
                      {editingProfile ? (
                        <div className="flex max-w-md flex-col gap-3">
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-gray-600">
                              Full name
                            </label>
                            <input
                              value={profileName}
                              onChange={(e) => setProfileName(e.target.value)}
                              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-gray-600">
                              Mobile (+974)
                            </label>
                            <input
                              value={profilePhone}
                              onChange={(e) =>
                                setProfilePhone(sanitizeQatarPhoneInput(e.target.value))
                              }
                              maxLength={8}
                              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
                            />
                          </div>
                          {canAddEmail ? (
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-gray-600">
                                Email (optional)
                              </label>
                              <input
                                type="email"
                                value={profileEmail}
                                onChange={(e) => setProfileEmail(e.target.value)}
                                autoComplete="email"
                                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
                              />
                            </div>
                          ) : null}
                          <div className="flex flex-col-reverse gap-2 sm:flex-row">
                            <button
                              type="button"
                              onClick={() => setEditingProfile(false)}
                              className={`${tw.btnOutline} w-full flex-1 justify-center text-sm sm:w-auto`}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={profileSaving}
                              onClick={() => void saveProfile()}
                              className={`${tw.btnPrimary} w-full flex-1 justify-center text-sm disabled:opacity-50 sm:w-auto`}
                            >
                              {profileSaving ? "Saving..." : "Save"}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <dl className="grid gap-3 text-sm sm:grid-cols-2">
                          <div>
                            <dt className="text-gray-500">Name</dt>
                            <dd className="font-semibold text-gray-900">{customer.name || "—"}</dd>
                          </div>
                          <div>
                            <dt className="text-gray-500">Mobile</dt>
                            <dd className="font-semibold text-gray-900">
                              {customer.phone || "—"}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-gray-500">Member since</dt>
                            <dd className="font-semibold text-gray-900">
                              {customer.createdAt
                                ? new Date(customer.createdAt).toLocaleDateString(undefined, {
                                    month: "short",
                                    year: "numeric",
                                  })
                                : "—"}
                            </dd>
                          </div>
                        </dl>
                      )}
                    </section>

                    <section className="px-4 py-4 sm:px-5 sm:py-5">
                      <h2 className="mb-3 text-sm font-semibold text-gray-900">
                        {isPhoneOnlyAccountEmail(customer.email) ? "Sign-in" : "Email Address"}
                      </h2>
                      {isPhoneOnlyAccountEmail(customer.email) ? (
                        <p className="text-sm text-gray-700">
                          This account signs in with{" "}
                          <span className="font-semibold text-gray-900">
                            {customer.phone || "a mobile number"}
                          </span>
                          . Add an email from Edit above to receive order updates by email.
                        </p>
                      ) : (
                        <>
                          <input
                            readOnly
                            value={customer.email}
                            className="w-full max-w-md rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700"
                          />
                          <p className="mt-2 text-xs text-gray-500">
                            Email is used for order updates and cannot be changed here.
                          </p>
                        </>
                      )}
                    </section>
                  </div>
                )}
              </div>
            ) : activeSection === "password" ? (
              <div className="rounded-sm border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-100 px-4 py-3 sm:px-5 sm:py-4">
                  <h1 className="text-base font-semibold text-gray-900 sm:text-lg">Change Password</h1>
                </div>
                <AccountChangePasswordSection />
              </div>
            ) : activeSection === "addresses" ? (
              <div className="rounded-sm border border-gray-200 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-gray-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
                  <h1 className="text-base font-semibold text-gray-900 sm:text-lg">Manage Addresses</h1>
                  {addressFormMode === "none" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setEditAddress(null);
                        setAddressFormMode("add");
                      }}
                      className={`${tw.btnPrimarySm} w-full rounded-sm !px-4 !py-2 text-sm sm:w-auto`}
                    >
                      + Add a new address
                    </button>
                  ) : null}
                </div>

                {addressFormMode !== "none" ? (
                  <div className="border-b border-gray-100 px-4 py-4 sm:px-5 sm:py-5">
                    <h2 className="mb-4 text-sm font-semibold text-gray-900">
                      {addressFormMode === "edit" ? "Edit address" : "New address"}
                    </h2>
                    <CustomerAddressForm
                      key={editAddress?._id ?? "new"}
                      initial={editAddress}
                      defaultFullName={customer?.name ?? ""}
                      defaultPhone={customer?.phone ?? ""}
                      showDefaultToggle={!addresses.some((a) => a.isDefault)}
                      onCancel={() => {
                        setAddressFormMode("none");
                        setEditAddress(null);
                      }}
                      onSubmit={async (payload) => {
                        if (addressFormMode === "edit" && editAddress?._id) {
                          await updateAddress.mutateAsync({
                            addressId: editAddress._id,
                            payload,
                          });
                          showSuccess("Address updated");
                        } else {
                          await addAddress.mutateAsync(payload);
                          showSuccess("Address added");
                        }
                        setAddressFormMode("none");
                        setEditAddress(null);
                      }}
                    />
                  </div>
                ) : null}

                <div className="px-4 py-4 sm:px-5 sm:py-5">
                  {addressesLoading ? (
                    <p className="text-sm text-gray-500">Loading addresses...</p>
                  ) : addresses.length === 0 && addressFormMode === "none" ? (
                    <p className="text-sm text-gray-600">
                      No saved addresses. Add one to use at checkout.
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-4">
                      {addresses.map((address) => (
                        <li
                          key={address._id ?? formatCustomerAddressLines(address)}
                          className="rounded-lg border border-gray-200 p-4"
                        >
                          <div className="mb-2 flex flex-wrap items-center gap-2">
                            {address.label ? (
                              <span className="text-xs font-bold uppercase text-gray-600">
                                {address.label}
                              </span>
                            ) : null}
                            {address.isDefault ? (
                              <span
                                className="rounded bg-gray-100 px-2 py-0.5 text-[10px] font-bold"
                                style={{ color: Colors.base_color }}
                              >
                                Default
                              </span>
                            ) : null}
                          </div>
                          <p className="text-sm font-semibold text-gray-900">{address.fullName}</p>
                          <p className="text-xs text-gray-600">{address.phone}</p>
                          <p className="mt-2 text-sm text-gray-700">
                            {formatCustomerAddressLines(address)}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold">
                            {!address.isDefault && address._id ? (
                              <button
                                type="button"
                                onClick={() =>
                                  void setDefaultAddress.mutateAsync(address._id!).then(() =>
                                    showSuccess("Default address updated")
                                  )
                                }
                                style={{ color: Colors.base_color }}
                              >
                                Set as default
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => {
                                setEditAddress(address);
                                setAddressFormMode("edit");
                              }}
                              style={{ color: Colors.base_color }}
                            >
                              Edit
                            </button>
                            {address._id ? (
                              <button
                                type="button"
                                className="text-red-600"
                                onClick={async () => {
                                  try {
                                    await deleteAddress.mutateAsync(address._id!);
                                    showSuccess("Address removed");
                                  } catch (err) {
                                    showError(getApiErrorMessage(err, "Could not remove address"));
                                  }
                                }}
                              >
                                Remove
                              </button>
                            ) : null}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ) : null}
        </StoreAccountLayout>
      </div>
    </div>
    </>
  );
}
