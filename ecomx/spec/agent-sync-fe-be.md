# Frontend ↔ Backend — agent sync (Skynet commerce)

**Purpose:** Single reference for agents working in **either** repo so behavior, contracts, and recent UI rules stay aligned. Update this file when you change cross-cutting behavior.

| Repo | Path | Role |
|------|------|------|
| Storefront + admin UI | `Ecommerce-frontend/ecomx` | Next.js client; no DB |
| API | `Ecommerce-Backend/store` | Express + Mongoose; source of truth; in-memory GET cache + rate limits (see backend `spec/caching-rate-limit-scaling.md`) |
| Native UI reference | `ecommerce-mobile-app` | Parity for mobile web tabs/theme (not shared runtime) |

Backend mirror of this doc: `Ecommerce-Backend/store/spec/agent-sync-fe-be.md` (keep in sync).

---

## Bulk product import / export

- **Branches:** FE `bulk-upload`, BE `bulk-upload-node`.
- **APIs (admin):** `GET /products/bulk/template`, `POST /products/bulk/validate` (multipart `file`), `POST /products/bulk/confirm` `{ importId }`, `PATCH /products/bulk/history/:id/rows/:row` (edit name/sku/price/stock/brand/categoryCode, then revalidate), `DELETE /products/bulk/history/:id/rows/:row` (skip row, then revalidate remaining), `GET /products/bulk/export`, `GET /products/bulk/history`, `GET /products/bulk/history/:id/errors`. Preview rows include `edit` fields. Removed rows are `skipped` and omitted from the response.
- **Template rules:** Rows **1–3** locked help (do not type). Data from **row 4**. **CategorySlug*** = category `slug` (e.g. Hardware → `hardware`); Categories sheet columns Slug/Name/ParentSlug/Path. No Excel dropdowns. Upload must be **.xlsx** (Numbers: Export To → Excel). FE: click browse + drag-and-drop both enabled; clears file input after each pick so the same path can re-upload after edits. Confirm uses `AlertDialog` (not `window.confirm`). Same file may be re-uploaded without rename; catalog is checked — if products were deleted they import again; if still present, rows are duplicates. Imports = **draft**. Parser accepts header row shift, case-insensitive headers, rich-text cells; CategorySlug* matches slug (any case) or a unique category name. Confirm returns fileName/preview; FE invalidates product list cache. Multer/xlsx errors return 400.
- **FE:** Products — **Add Product** in header; **Bulk upload** on the right of the list toolbar (`/admin/products/bulk`). Bulk page uses `PageHeader` `showBackButton` (ArrowLeft, left of title) to return to products. Toolbar filter **All sources** → Bulk upload / Manual (`?bulkImported=true|false`). Bulk page has **Download products** (`GET /products/bulk/export`) so ExistingProductId and Stock can be edited and re-uploaded. Preview shows Stock.
- **Excel update:** `ExistingProductId` updates that tenant product. Blank cells keep the current value. Name, CategorySlug, Price, and Stock are not required on update. Stock is optional on create and update; blank Stock on update does not change quantity. Filled Stock must be a number ≥ 0 and not below `reservedStock`. Stock changes write an inventory log. Status, images, and slug stay unchanged. Blank ExistingProductId still creates a draft.
- **BE:** Product field `bulkImported` (default false); set `true` on Excel bulk insert. List filter `?bulkImported=true|false` (auto-backfill from confirmed import history when `true`; `false` matches missing/`≠ true`).

## Admin list row selection (products + categories)

- **FE:** `/admin/products` and `/admin/categories` have a checkbox column. Header checkbox selects/clears the **current page**; selection stays across pages and clears when search/filter changes. Checkbox clicks do not open the row. Shared `useListSelection` + `ListBulkBar` (`components/admin/shared`). Max **100** ids. Status apply and delete use `AlertDialog` / `DeleteDialog`. Bulk bar uses the same `ListFilterSelect` (`admin-filter-select`) as list filters, and admin button sizing (`h-10`, navy Apply, outline Delete/Clear).
- **List order:** Admin products default `sortBy=createdAt&sortOrder=desc`. Many catalog/bulk rows have `updatedAt` but no `createdAt`, so a plain `createdAt` sort was unstable. List query falls back to ObjectId time when `createdAt` is missing, then `_id`, so newest stays first and bulk rows follow upload order. New bulk inserts set `createdAt`.
- **Products status:** `draft` | `active` | `archived`. **Categories status:** Active / Inactive (`isActive`).
- **BE (admin/superadmin, tenant-scoped):** `PATCH /products/bulk/status` `{ ids, status }`; `POST /products/bulk/delete` `{ ids }` (mounted on `/products/bulk` before import routes). `PATCH /categories/bulk/status` `{ ids, isActive }`; `POST /categories/bulk/delete` `{ ids }` (registered before `PATCH|DELETE /:id`). Invalid/empty ids → 400; none matched → 404. Delete matches single-row hard delete. Mutations bust store catalog cache.

---

## Product display order (/shop default order) — FE + BE contract

- **BE:** `Product.displayOrder` (Number, `null`/missing = not positioned, 0–100000, validated on create/update). `GET /products?sortBy=displayOrder` (`sortOrder` defaults to `asc`): positioned products first by number, unpositioned after, newest first within ties. Existing products need no migration.
- **FE:** edited **only** in the admin product form (`Display Order (/shop)`, `lib/admin/product-form.ts`; empty sends `null` to clear). The admin list shows it read-only; the toolbar filter "Shop order" sorts by it (default stays newest first). `/shop` default "Relevance" (desktop `ShopPage.tsx` and mobile `mobileSortToQuery`) uses `sortBy=displayOrder&sortOrder=asc`; other sort options are unchanged.
- Deploy BE before FE (an old BE ignores the unknown sort and falls back to `createdAt`).

## Phone / WhatsApp OTP accounts — no placeholder email or name — FE + BE contract

- **BE:** `loginWithVerifiedPhone` (used by MSG91 and WhatsApp OTP verify) no longer creates `<digits>@<slug>.phone.local` or `Customer 1234`. New phone customers have **no `email` field** and `name: ""` unless the client sent a name. `Customer.name`/`email` are not required; the `{ tenantId, email }` unique index is **partial** (`email` is a string). **Existing databases need `scripts/migrate-customer-email-index.js --apply` (dry run by default; back up first; check the printed DB name) before deploying this code.** Legacy `.phone.local` customers are untouched; auth responses return their email as `""`.
- **Profile:** `PATCH /customers/profile` accepts `email` only to **add** one when the account has none (or only a legacy placeholder): format-checked, unique per tenant, saved with `isEmailVerified=false`. Changing an existing real email is still rejected (400).
- **FE:** `isPhoneOnlyAccountEmail` (`lib/auth-utils.ts`) is true for empty and `.phone.local` emails. The account page shows an optional Email field in Edit for those accounts and falls back to "—"/"User" for a blank name. `ApiCustomer.email` can be empty at runtime.

## OTP modal UI (`components/auth/OtpVerifyCard.tsx`)

- The destination (phone/WhatsApp number) is kept on one line (`nowrap`; emails may wrap). The circle row has `ROW_PAD` padding because the row clips overflow (focus scale, spinner ring and glow were being cut off). Keep that padding if you resize the row.

## Content pages (fixed CMS)

- Fixed slugs: `faq`, `terms-and-conditions`, `cancellation-policy`, `cookie-policy` (`contentPage.defaults.js` / FE `FIXED_CONTENT_PAGE_RESOURCES`).
- Admin: `GET /content-pages/manage/slug/:slug` (auth + tenant). Storefront: `GET /content-pages/slug/:slug` (published only).
- **Seed behavior:** `ensureDefaultPages(tenantId)` inserts **only missing** fixed slugs (does not skip when the tenant already has other pages). Existing edited pages are never overwritten.
- Storefront cookie page still has `COOKIE_POLICY_FALLBACK_BODY` if the CMS row is absent.

---

## Address detail fields (landmark, alternate phone) — 2026-12-23

- Customer addresses (`POST/PUT /customers/addresses`) and the order `deliveryAddress` snapshot accept two optional fields: `landmark` (max 100) and `alternatePhone` (E.164, 7–20 chars; empty allowed). Both default to `""`, so existing documents and older clients are unaffected.
- The storefront renders these with the main address box from one config, `ecomx/lib/store/address-form-config.ts`. `line1` stays the single "Address (Area and Street)" text. The mobile app does not send the new fields yet.

## Delivery location (Mapbox) — FE + BE contract

- The storefront finds the delivery point with Mapbox in the browser (map + Search Box, temporary geocoding) and sends only the pin to `GET /locations/validate?lat&lng`, which stays the single source of deliverability, distance, charge, area and district.
- The storefront no longer calls `GET /locations/search` or `GET /locations/check-delivery`. The backend keeps serving them (unused by the storefront); remove only after confirming no other client uses them.
- A delivery selection needs `lat`/`lng`; saved addresses without a pin must be re-pinned before checkout. Orders already require `deliveryAddress.lat`/`lng`.
- The admin store-origin lookup (`GET /delivery-settings/geocode`) stays on Nominatim.

## Product image finder

- Admin products list supports `imageStatus=missing|partial|complete`, derived from existing `thumbnail` and `images` (no stored status). Missing: no thumbnail and no images. Complete: thumbnail and at least one image. Partial: any other combination.
- **Find Images** is on the products toolbar, under each product name, in the Images column, on product detail Media, and on the product edit Media section. The toolbar button filters products with missing images. The finder shows Google image results in the panel (query defaults to the product name), with **Open in Google Images** as the fallback. **Add Product** has **Search Images**: pick, crop, confirm rights, then upload through `/upload/products` into the form.
- **Image search:** `GET /products/images/search?q=` (admin) returns `{ results: [{ url, thumbnail }] }`, max 20, from SerpApi's Google Images engine (`productImage.search.js`, the only file to change to swap providers). Needs `SERPAPI_API_KEY` on the backend; without it 503. 429 when the SerpApi limit is reached, 502 on other failures. The panel imports `url` and falls back to `thumbnail`.
- Google Images search opens large results (`tbs=isz:l`). Copy an image address, then click the empty URL field or **Paste copied URL** to fill the input and preview it. Pasting an image URL into the finder does the same. Copied image files still paste into the editor.
- Admin APIs (`protect` + admin/superadmin, tenant-scoped): `POST /products/images/import-url` `{ url }`, `GET /products/images/:productId/next`, `POST /products/images/:productId` multipart `image` plus `rightsConfirmed`, `PATCH /products/images/:productId` `{ images, thumbnail, confirmRemove }`.
- External import allows only http/https, resolves DNS, blocks private/metadata addresses, pins the resolved IP, rechecks redirects, limits size to 12MB and time to 20s, and accepts JPEG/PNG/WebP by file signature. Local finder uploads accept JPEG/PNG/WebP up to 12MB; the saved edited file stays within the existing 5MB upload limit.
- Confirmed images are standardized with Sharp to a white contain canvas (default 1600×1600, WebP quality about 88–92) and uploaded to `skynet-store/products`. Compression stays light so HD detail is kept, and quality is reduced only when the file is above 900KB. Product update writes only `images`, `thumbnail`, and optional `imageFingerprints`. If save fails, the new Cloudinary asset is removed. Replaced or removed assets are deleted only when unused by another product in the tenant.
- Optional `imageFingerprints` (`url` + SHA-256) skips duplicate processed images. Existing products without the field stay valid.
- Max 5 images, matching existing product upload. Storefront and mobile continue to read `thumbnail` and `images` URLs.
- Background removal runs in the browser and clears a connected plain edge background. It is separate from white padding. No paid image API or background-removal package is used.
- Image editor preview keeps the last rendered image while the next preview is prepared. The caption stays fixed, and preview refresh does not depend on parent callback identity. Wheel zoom uses a non-passive listener.
- New dependency: backend `sharp` (Apache-2.0). Restart the API after deploy so the new routes load. No new environment variables.

## Admin light-mode labels

- View field labels (`ViewField`, form labels) use `text-slate-600` in light mode and `text-slate-300` in dark mode so names such as Free Shipping, Digital, Featured stay readable on white cards.
- Gray / inactive badges use slate text on a light slate background (`adminStatusBadge.gray` and list status pills). `html:has(.admin-shell) .bg-muted` stays the admin muted surface, and `.text-muted` uses muted-foreground so dialog copy stays visible in light mode.

## Admin panel sidebar & theme

- **Layout shell:** `admin/layout.tsx` uses `.admin-layout-canvas` (soft green/blue gradient) with floating **card** sidebar + main column (`rounded-2xl` border/shadow). Navbar `tone="surface"` on dashboard shell (light header; search/notifications/theme use `default` chrome).
- **Sidebar:** Light glass card; expanded = labels + header collapse control; **collapsed rail** (`w-[4.25rem]`, `data-collapsed`) = centered logo, square icon buttons (`h-10 w-10`), expand control above profile footer (no cramped header toggle). **Profile footer** from `useAuth`. Mobile: slide-over.
- **Dashboard layout:** Overview/performance banner **commented out**. KPI stats, then **guest activity cards** directly under them; guest top-viewed chart stays lower. Charts: 3-col (order status / monthly revenue / sales) → 2-col (revenue trend + order volume) → 3-col (customer / category / pie). Performance metrics card hidden.
- **List pages shell:** Main content fills the outer admin card (no nested `admin-main-surface` padding ring). `BackPanel` list mode (`showBack=false`, no tabs/footer) is **flush** — no inner border/shadow/outer gap; `ListPageShell` drops extra `p-6` so content stays inside the marked main column.
- **Theme toggle:** `AdminThemeToggle` swaps a single icon; `.admin-theme-toggle` excluded from global theme cross-fade transitions (no button shake).
- **Dashboard cards:** `adminPanelCard` uses `rounded-3xl` + existing glass tokens (`lib/admin/card-styles.ts`); data/API unchanged.

---

## 1. Mobile web shell (`store-shell--mobile-web`)

- **Breakpoint:** Phone layout is `max-width: 767px` (`md:hidden` / `isPhoneViewport()`). Tablet/desktop use existing `ShopPage`, `Header`, drawers.
- **iOS width:** Root `app/layout.tsx` inline scripts run `MOBILE_VIEWPORT_BOOTSTRAP_SCRIPT` + `MOBILE_APPEARANCE_BOOTSTRAP_SCRIPT` before hydration; `MobileViewportFix` keeps sync after. `store-mobile-web-doc` on **`html` only** (avoids body hydration mismatch); `--store-vw` / `--store-vh` / **`--store-keyboard-inset`** from `visualViewport`. Root `viewport.interactiveWidget: overlays-content`.
- **Location search (phone):** `LocationAreaSearchInput` `presentation="auto"` opens a **full-screen modal** (input pinned at top, results list scrolls below — not an absolute dropdown). Desktop keeps inline combobox. `MobileDeliveryAreaSheet` is a full-viewport / centered modal (not bottom sheet).
- **Loading UI (phone):** Use `components/store/mobile/MobileSkeletons.tsx` + `.mobile-skeleton` tokens for API fetches (shop/deals grids, cart suggestion rail, PDP, search) — not full-page gray blocks or text-only loaders.
- **Shop filter badge:** `countMobileListingFilters` + `MobileShopListingToolbar` `activeFilterCount` — sums category section + each offer/price filter; combined with route category when any extra filter is applied (`routeDepartmentId` suppresses badge only for category-only URLs).
- **Saved addresses (mobile web):** `MobileAccountAddressesScreen` / `SavedAddressCard` — parity with Expo account addresses; `formatCustomerAddressLines` hides delivery meta tokens in display.
- **Delivery area (mobile):** Cached in `STORAGE_KEYS.CHECKOUT_ADDRESS` — `hasSavedDeliveryArea()`, `persistDeliveryCheckResult()` from delivery sheet; autocomplete dropdown stays closed until user edits (`openDropdownOnlyAfterUserInput`).
- **Filter sheet:** Category/offers checkboxes + **See N products** footer + filter icon badge use **base/navy** (`--mobile-cta`); only **Deals** FAB stays orange (`#ea580c`). Multi category: `catfilter` comma-separated ids; combined with `search` query on listings. Scope: `pruneAncestorCategoryFilterIds` + `resolveMobileListingScopeIds` (ancestor ids in `catfilter` ignored when a descendant is also selected). **Facet counts:** `useMobileListingFacets` loads a scoped facet slice (route + search, not current `catfilter`) and shows per-option counts in the sheet (parity with Expo listing filters; no new API).
- **Web push (customer):** FCM register failures must **not** use global error toasts — inline copy in `OrderPushSettingsPanel` / sheet only. No auto push sheet ~800 ms after login; prompts from account, post-order, or `skynet-open-push-prompt`. `POST /customers/profile/fcm-token` is coalesced in-flight; focus + visibilitychange share one sync. Backend retries Mongoose `VersionError` so a concurrent second register still returns success.
- **PDP footer (phone):** `MobileProductPurchaseFooter` — transparent shell (no header bar); navy add / charcoal buy pills above tab bar; quantity in `ProductPurchasePanel`.
- **Tab bar:** `MobileStoreTabBar` — Home, Shop, center **Deals** FAB, Account, Cart (opens overlay). Hidden on `/checkout`, `/reset-password` (`shouldShowMobileTabBar`).
- **Account tab (admin):** `MobileAccountTab` shows **Admin panel** → `ADMIN_ROUTES.dashboard` when `canAccessAdminPanel(role)` (parity with `StoreAccountMenu` on desktop).
- **Cart / checkout (phone):** Add to cart does **not** open cart sheet; **Place order** in cart uses `router.replace(/checkout)`; checkout is full-screen overlay (`z-152`), cart sheet suppressed on checkout route.
- **Orders (phone):** `/orders` uses `MobileOrdersScreen` (native `orders/index.tsx` parity); store header hidden on `/orders` (`shouldHideStoreHeaderOnMobile`).
- **Tab bar (phone):** Navy glass pill **58px**, white icons only + center **Deals** label; FAB **60px** orange `#ea580c` above pill (`mobile-chrome.ts` constants). Tokens in `globals.css` under `.store-shell--mobile-web` (`@media max-width 767px`).
- **Cart overlay:** `MobileCartScreen` — `bottom: var(--mobile-tab-bar-footprint)`, `z-index: 120`; tab bar `z-index: 140`. **Exit paths:** header back, Cart tab again (toggle), any other tab (closes then navigates), route change, Escape. `onCartClose` from `StoreShell`.
- **Chrome classes:** Prefer `mobile-chrome-*`, `mobile-glass-*`, `mobile-canvas-bg` on phone screens so **light/dark** follow `data-store-appearance` on `<html>` and `data-appearance` on the shell.

### Appearance (FE only; native uses `skynet_theme` in AsyncStorage)

| Item | Value |
|------|--------|
| Preference | `light` \| `dark` \| `system` |
| Storage | `localStorage` key `skynet_theme` (+ legacy `skynet_mobile_appearance`) |
| Cookie | `skynet_theme` (SSR on `<html data-store-appearance>`) |
| UI | Account → inline segmented **System / Light / Dark** (`MobileAppearanceSegmented`) |
| Sync | `MobileAppearanceSync`, `useMobileAppearance`, bootstrap in `app/(store)/layout.tsx` |
| Hydration | `suppressHydrationWarning` on `<html>`; bootstrap only patches when effective theme differs |

Active segmented pill uses **home navy** `#0a255d` (not emerald CTA from native).

### Shop (mobile)

| Rule | Implementation |
|------|----------------|
| No category tab screen | `ShopPageClient` → `MobileShopListingTab` for `/shop` (except `?deals=1`) |
| No brand filter UI | `SHOW_SHOP_BRAND_FILTERS = false` in `lib/store/shop-filters.ts` (sidebar + mobile sheets + chips) |
| Search | `MobileSearchTrigger` on home + shop; full UI `MobileSearchScreen` |
| Deals page | `/shop?deals=1` → `MobileDealsTab` |
| Mobile shop/deals chrome | Header row: **title · compact search · cart** (`MobileSearchTrigger` `compact`); categories in **Filter → Category** |

`shopUrl()` in `lib/routes.ts` — `category`, `search`, `deals`, `listing`, filters as query params.

---

## 2. Orders — FE + BE contract

**Backend** (`store/src/modules/order/`):

- New customer orders: `status: "pending"`, `paymentStatus: "pending"` (COD and online until confirmed).
- Customer **cancel:** only when `status === "pending"` (`cancelOrder` in `order.service.js`).
- Admin status transitions: validation in `order.validation.js` — do not reintroduce customer-cancel after confirmed or auto-confirm on COD without product approval.
- **Place order:** `POST /orders` without `items` orders the server cart, then clears it. With `items: [{ productId, quantity }]` (1–10 lines) it orders **only** those lines ("Buy now"): the server takes name, price and stock from the DB, ignores any client price, applies no coupon, and does not read or clear the cart. Logic in `order.directItems.js`.

**Frontend** (`ecomx`):

- Status labels / transitions: `lib/Constant.ts`, `components/Orders.tsx`, `components/store/OrderDetailClient.tsx`, admin `app/(admin)/admin/orders/[id]/page.tsx`.
- Must match API responses; never assume paid = confirmed.

**When changing order status rules:** update BE validation + service, then FE constants and both customer + admin UIs in the same PR or paired PRs.

---

## 3. Push notifications — FE + BE contract

**Backend** (`store/src/modules/push/`):

- FCM send path; templates in `push-templates.js`.
- **Order placed (COD):** no online-payment / 10-minute copy — body mentions **cash on delivery** (`paymentMethod: cash_on_delivery` on order context).
- Android FCM: `channelId: skynet_orders`, `color: #0E2A5E`, `icon: notification_icon` (must match Expo prebuild drawable).
- Register/revoke customer device tokens; avoid duplicate active tokens per customer where implemented.

**Frontend** (`ecomx`):

- `lib/firebase/register-push.ts`, `public/firebase-messaging-sw.js` (generated via `scripts/write-firebase-sw.cjs`).
- SW notification **icon/badge:** `public/icon.png` (Skynet launcher mark) — keep in sync with native `assets/images/icon.png` when branding changes.
- Foreground: read `data.title` / `data.body` in `onMessage`.
- Re-enable flow: unsubscribe + retry `getToken` after user turns notifications back on.

**Native app** (`ecommerce-mobile-app`):

- `expo-notifications` plugin uses `assets/images/notification-icon.png` (white silhouette on transparent) — **not** full-color `icon.png` (Android shows a black square otherwise).
- Rebuild Android/iOS after icon or `app.config.ts` notification changes.

**Deploy:** Frontend rebuild for SW + `public/icon.png`; backend deploy for template copy; **new native build** for notification icon.

**Web push (not a PWA):** No `manifest.webmanifest`, no install prompts — only FCM + `firebase-messaging-sw.js` for background delivery. **Android/Chrome:** browser tab. **Mac Safari 16+:** allow site under Websites → Notifications. **iPhone/iPad Safari:** same browser flow when `isSupported()` + permission; Firebase Console must have **APNs** for web push. Copy: `push-platform-hints.ts` (no Add to Home Screen / install steps).

---

## 4. Auth / OTP (FE + BE)

- WhatsApp / MSG91 / email OTP: see `ecomx/spec/whatsapp-otp-spec.md` and `store/spec/whatsapp-otp-spec.md`.
- Phone OTP must not break email/password or Google paths.

---

## 5. Agent checklists

### Mobile web UI (FE)

1. Test **light and dark** (Account → Appearance).
2. Tab bar visible on **cart**, deals FAB size, shop listing + deals.
3. `npx tsc --noEmit` or `npm run build` in `ecomx/`.

### Order / push (FE + BE)

1. BE: hit cancel + admin transition endpoints on a **pending** test order.
2. FE: customer orders list + detail; admin order detail.
3. Push: one registration per browser; foreground toast on data payload.

### Documentation

1. Append dated notes to `ecomx/spec/mobile-web-agent-changelog.md` for UI-only deltas.
2. Update **this file** and `store/spec/agent-sync-fe-be.md` when contracts or flags change.

---

## 6. Changelog pointer

Incremental mobile UI history: [`mobile-web-agent-changelog.md`](./mobile-web-agent-changelog.md).

---

## 7. Local test merge (no commit) — 2026-12-08

For integration testing only (not pushed):

| Repo | Branch | Source merged into trunk |
|------|--------|---------------------------|
| Frontend | `main` | `origin/fix/shopper-flow-bugs` (`git merge --no-commit --no-ff`) |
| Backend | `master` | `fix/review-rating-breakdown` (changes staged, no commit) |

**Undo:** Frontend — `git merge --abort` if `MERGE_HEAD` exists, else `git reset --hard origin/main`. Backend — `git restore --staged . && git checkout -- .` on `master`.

## WhatsApp order alerts — FE + BE contract

Full spec: `spec/whatsapp-order-alerts-spec.md`. Admin only (`admin`, `superadmin`, plus `developer`/`owner`).

| Route | Body | Result |
|---|---|---|
| `GET /order-alerts` | | `{ orderAlerts: { enabled, configured, recipients[{ id, name, phone, lastSend }], version } }` |
| `PATCH /order-alerts` | `{ enabled?, recipients?: [{ id?, name, phone }], version? }` (the whole list, max 5; `version` is required with it, and a stale one is a 409) | same as `GET` |
| `POST /order-alerts/recipients/:id/test` | | `{ lastSend }`; 10 per hour per IP |
