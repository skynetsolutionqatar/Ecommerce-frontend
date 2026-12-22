# Mobile web UI — agent changelog

Track incremental mobile storefront (`store-shell--mobile-web`) changes.  
**Cross-repo contracts:** [`agent-sync-fe-be.md`](./agent-sync-fe-be.md).

---

## 2026-12-22 — Mapbox delivery map and search (replaces Leaflet + area search)

- **Change:** `LocationAreaSearchInput` (and its full-screen phone modal) is removed. Every delivery-location field uses `PlaceSearchInput` (Mapbox Search Box, inline suggestion list). The map is `DeliveryMapPicker` on Mapbox GL with a Street/Satellite toggle (44 px tap targets on phones).
- **Checked (390 px):** suggestion list renders above `MobileDeliveryAreaSheet` and is not clipped; mobile checkout map has no horizontal scroll.
- **Open risk:** the 2026-12-09 entry below moved search into a full-screen modal because the keypad hid an inline dropdown. The Mapbox list is inline again. Verify on a real Android and iPhone that suggestions stay visible with the keyboard open; if not, wrap `PlaceSearchInput` in the same full-screen modal on phones.

---

## 2026-12-09 — Location search modal (phone)

- **Problem:** Bottom-sheet + absolute dropdown hid under the keypad.
- **Fix:** Phone uses **full-screen location modal** (`LocationAreaSearchInput` `presentation="auto"`): search field at **top**, suggestions as a **scrollable list**. Desktop stays inline dropdown. Delivery area UI is a full-viewport/centered modal (`MobileDeliveryAreaSheet`), not a bottom sheet.

## 2026-12-09 — Keyboard covering location / delivery area input

- **Cause:** `interactiveWidget: overlays-content` — soft keyboard overlays fixed bottom sheets; on Android Chrome `visualViewport` often **does not shrink**, so inset stayed `0`.
- **Earlier attempt:** keyboard-inset lift + estimate (kept for other sheets). Prefer location **modal** for area search UX.

---

## 2026-12-08 — Auth: split card (reference + SKYNET)

- **`LoginModal`** removed; **`/login`** & **`/register`** pages only (`auth-navigation` redirects).
- **`(auth)/layout`:** Split card **42/58**; right column **centered form** `max-w-[22.5rem]` (~360px); soft inset field card on desktop; larger auth headings.
- **`AuthPageModeSwitch`:** Pill **Sign up** / **Sign in** toggles (active = navy fill), replaces footer text link.
- **`AuthStoreFormShell`:** Left-aligned titles on desktop (“Create your account” / “Sign in to your account”).

---

## 2026-12-08 — Auth layout proportions (login / register)

- **Form width:** Desktop login/register capped at **340px** (`AuthStoreFormShell`); mobile max **400px**. Input components unchanged.
- **Card:** Narrower max width (~820px), taller min/max height; navy panel **~42% / 340px**; form column centered with tight horizontal padding.

---

## 2026-12-08 — Auth layout spacing (login / register)

- **Whole auth card centered:** Gray viewport + flex **`items-center justify-center`**; rounded split card (not full-bleed mobile); form column **`max-w-md`** centered. Titles/footer centered on desktop too.
- **Vertical center:** Navy aside + login/register form column use **`justify-center`** / **`items-center`** so content sits mid-panel, not pinned top.
- **Left panel:** Replaced `justify-between` stretch with tight **`gap-4`** stack; `p-6`, narrower width; smaller wordmark margins.
- **Shell / form:** Less outer `md:py` / padding; **`AuthStoreFormShell`** — drop duplicate logo on **md+**, flatter form card on desktop, reduced horizontal padding on mobile.

---

## 2026-12-08 — Auth layout aside wordmark (desktop)

- **`app/(auth)/layout.tsx`:** Navy left panel uses typographic **SKYNET** wordmark (gradient **NET**, accent rule, subtle rings) instead of **`BrandLogo`**; links home. Mobile form shell logo unchanged.

---

## 2026-12-08 — Auth: pages + delayed desktop sign-in modal

- **Sign in vs register:** **Sign in** → **`/login`**, **Create account** / **Start Here** → **`/register`** (header/account, orders, checkout, guest account sections). Redirect helper: **`lib/store/auth-navigation.ts`** (`authLoginHref` / `authRegisterHref`). **`LoginModal`** (desktop prompt only): register control navigates to **`/register`**, not in-modal signup. **`GuestAuthButtonPair`** for shared empty-state CTAs.
- **Sign in / register:** Header and account actions go to **`/login`** and **`/register`** (desktop + mobile). Legacy **`LoginModal`** from `StoreShell` is **commented**, not deleted.
- **Auth = pages only:** Removed **`DesktopLoginPrompt`** / delayed **`LoginModal`** on storefront. **`/reset-password`** moved to **`(auth)`** layout with **`AuthStoreFormShell`** (same as login/register); store-shell modal removed. **`LoginModal`** kept for legacy reference only (no store mounts).
- **Auth layout (md+):** Split card — navy aside + form column (`app/(auth)/layout.tsx`).

---

## 2026-12-08 — Mobile filter sheet (reverted)

- Reverted session filter-sheet experiments (facet scope, footer preview count, clear-all URL). Mobile filters behave as on **`origin/main`** (Flipkart-style facet rows + **See N** from applied PLP `resultCount`).

---

## 2026-12-08 — Desktop header category strip on scroll

- **`Header.tsx`:** Scroll down → **labels-only** compact strip (icons hidden, height ~34px); scroll up / top → full **icon + label** strip (~56px). No longer collapses to zero height.

---

## 2026-12-08 — Desktop shop filter sidebar

- **Apply Filters** button hidden on desktop (`hideDesktopApplyButton` default) — filters still apply instantly on checkbox/toggle change; button kept in DOM.

---

## 2026-12-08 — Desktop shop: multi-select category filters

- **`FilterSidebar`:** Category (and brand) checkboxes toggle independently — was radio-style (`only one` / clear all).
- **`ShopPage`:** Multiple `filters.categories` → `resolveMobileListingScopeIds` + `useCategoryScopeProducts` (same scope rules as mobile `catfilter`).

---

## 2026-12-08 — Frontend performance (React Query + lazy chunks)

- **`lib/react-query/policy.ts`** — catalog `staleTime` 120s, `gcTime` 10m; purge user/admin queries on logout / account switch.
- **Lazy:** checkout route, push/cookie/guest trackers in store layout; existing drawer/search splits in `StoreShell` / home.
- **Removed:** SEO-only additions (sitemap, robots, PDP server metadata, JSON-LD) — perf scope only.
- Details: **`spec/frontend-performance-seo.md`** (performance section).

---

## 2026-12-07 — Push enable errors: no global toast

- **`OrderPushSettingsPanel`:** Removed `showError` / `showSuccess` toasts for push toggle (they covered shop/checkout). Success/failure copy is **inline** in the notifications panel/sheet only.
- **Silent re-sync** when status is **Turn on** (`granted` but no saved token) — auto `registerWebPushNotifications({ silent: true })` once per open; no permission prompt.
- **`PushPromptHost`:** Dropped automatic post-login sheet (~800 ms); sheet still opens from **Account → Notifications**, checkout order prompt, and `requestOpenPushPrompt`.

---

## 2026-12-07 — Shop filter facet counts (Flipkart-style)

- **`lib/store/mobile-listing-filter-facets.ts`** — client facet counts from a scoped product slice (`buildDepartmentScopeMap`, `buildMobileListingFacetCounts`, `formatFacetCount`, `flipkartSeeProductsLabel`).
- **`useMobileListingFacetProducts`** + **`useMobileListingFacets`** — fetch up to 200 products for facet math when the filter sheet opens (`enabled: filterOpen`); scope excludes active `catfilter` so option counts reflect route/search context.
- **`MobileShopFilterSheet`:** Per-row counts for departments, subcategories, brands, offers, under-QAR-300; footer **See N products** from `resultCount`.
- Wired on **`MobileShopListingTab`**, **`MobileDealsTab`** (`hasDiscount: true` facet query), **`MobileCategoriesTab`** (brand list + counts from `facets.brands`).

---

## 2026-12-07 — Account saved addresses (mobile, app parity)

- **`MobileAccountAddressesScreen`** + **`SavedAddressCard`** — same compact list as `ecommerce-mobile-app` (`account/addresses.tsx`): header subtitle “N saved”, **Add new address**, glass cards (label, default badge, name, phone, one-line address, Set default / Edit / Remove).
- Phone **`?section=addresses`** uses the mobile screen only (`md:hidden`); desktop **Manage Addresses** unchanged.
- **`formatCustomerAddressLines`** omits encoded delivery meta (ObjectIds / `::` in `line2`); **`sortAddressesDefaultFirst`** added.

---

## 2026-12-07 — Delivery area: set once, no stray autocomplete

- **`hasSavedDeliveryArea`**, **`persistDeliveryCheckResult`**, **`readDeliveryAreaPanelSnapshot`** (`checkout-address-cache.ts`) — verified area + `deliveryStatus` persist from the mobile delivery sheet; header/cart label stays in sync.
- **`LocationAreaSearchInput`:** `openDropdownOnlyAfterUserInput` — saved area hydrates without opening the suggestions list until the user types.
- **`DeliveryCheckPanel`:** hydrates from cache; picking a suggestion auto-verifies; sheet closes on success (`MobileDeliveryAreaSheet` → `onVerified`).
- **Cart:** **Place order** only opens the delivery sheet when no saved area (does not re-prompt when already set).

---

## 2026-12-07 — Cart product thumb in dark appearance

- **My cart:** Line-item thumbnails no longer use `mobile-search-field` (dark control background). Use `mobileProductImageFrameClass` + `productImageClass` so photos stay on light `#f8fafc` in dark mode (`globals.css` `.mobile-product-image-frame`).

---

## 2026-12-07 — Mobile listing filter scope fix

- **`catfilter` scope:** `pruneAncestorCategoryFilterIds` drops a checked department when a checked subcategory (or other descendant) is also in `catfilter`, so subcategory filters narrow the list instead of expanding to the whole department.
- **Before categories load:** `resolveMobileListingScopeIds` still scopes by raw `catfilter` ids (no flat “all products” flash while the category tree is loading).

---

## 2026-12-07 — Multi-select category filters + search

- **Filter sheet:** Multiple departments/subcategories via `categoryFilterIds`; URL `catfilter=id1,id2` (legacy single `subcategory` still parsed). Scope merges with `fetchProductsForCategoryScope` — works with **search** on shop/deals/categories listings (`resolveMobileListingScopeIds` in `lib/store/mobile-listing-filters.ts`).

---

## 2026-12-07 — PDP footer: standalone buttons (dark mode)

- **`MobileProductPurchaseFooter`:** Removed full-width chrome bar (`mobile-chrome-header-bg`, border, blur). Transparent shell — only **Add to Cart** / **Buy Now** pills above tab bar (no black strip in dark appearance).

---

## 2026-12-07 — Mobile accent: navy except Deals FAB

- Removed orange `#fb641b` from filter sheet (category checkboxes, **Apply** CTA) and filter toolbar count badge → `--mobile-cta` / `Colors.base_color`. **Deals** tab FAB `#ea580c` unchanged.

---

## 2026-12-07 — Filter category checkboxes + Flipkart PDP footer

- **Filter sheet → Category:** Checkboxes use **store base/navy** accent (`#0a255d` / `--mobile-cta`), not orange; **Apply** + filter count badge match base color. Orange reserved for **Deals** tab FAB only (`#ea580c`).
- **PDP (phone):** Sticky `MobileProductPurchaseFooter` above tab bar; button **style/colors match** prior in-panel CTAs (navy **Add to Cart** + cart icon, charcoal **⚡ Buy Now**). In-page CTAs hidden on `max-md`; desktop panel unchanged.

---

## 2026-12-07 — Mobile PDP cart, checkout navigation, orders list

- **Add to cart (PDP / shop):** No longer auto-opens cart overlay; toast **Added to cart** (`StoreProvider.handleAddToCart`). **Buy now** still goes to checkout.
- **Cart → checkout:** `router.replace(ROUTES.checkout)` from phone cart (avoids stacking product + checkout in history). Cart overlay hidden on `/checkout`; checkout uses `fixed inset-0 z-[152]`. Checkout back on phone reopens cart + `backOrHome`.
- **My orders (phone):** `MobileOrdersScreen` + `MobileOrderListCard` / `MobileOrderStatusPill` — parity with `ecommerce-mobile-app` (horizontal status filters, card layout, delivered invoice download). Desktop `Orders.tsx` unchanged (`md:` block).

---

## 2026-12-06 — Mobile bootstrap scripts + Account admin entry

- **React 19 / Next 16:** `MOBILE_APPEARANCE_BOOTSTRAP_SCRIPT` + `MOBILE_VIEWPORT_BOOTSTRAP_SCRIPT` moved from `(store)/layout` (`next/script` `beforeInteractive` in nested layout) to **root** `app/layout.tsx` as inline `<script dangerouslySetInnerHTML>` at start of `<body>` — fixes dev console error; keeps pre-hydration appearance/viewport behavior.
- **`MobileAccountTab`:** Signed-in users with `canAccessAdminPanel(role)` see **Admin panel** → `ADMIN_ROUTES.dashboard` (parity with `StoreAccountMenu`).

---

## 2026-12-07 — No PWA; web push only (Android + iOS Safari)

- **Removed:** `app/manifest.ts`, `appleWebApp` / install metadata — site is a normal website, not installable.
- **Push unchanged for Android:** FCM registration + `firebase-messaging-sw.js` (service worker ≠ PWA install).
- **iOS:** In-browser Safari hints (`push-platform-hints.ts`); relies on FCM `isSupported()` + user permission; APNs configured in Firebase for Safari web tokens.

## 2026-12-06 — Filter sheet tabs + appearance

- **Filter sheet:** Theme-aware `mobile-filter-sheet__*` nav — active section uses accent left bar + background (`light`/`dark`).
- **Appearance control:** Selected System/Light/Dark pill keeps navy background on the active option so label stays readable before the slider measures.

---

## 2026-12-06 — Push notification icon + COD copy (with BE / native)

- **Copy:** BE `ORDER_PLACED` — removed online-payment / 10-minute wording; COD uses pay-on-delivery message (`push-templates.js`).
- **Web icon:** `public/icon.png` (Skynet mark) for `firebase-messaging-sw.js` notifications.
- **Native:** `notification-icon.png` + `app.config.ts` expo-notifications icon (Android white silhouette); requires app rebuild.

---

## 2026-12-06 — Filter count badge (Flipkart-style)

- **`MobileShopListingToolbar`:** Count pill on the filter icon when applied filters &gt; 0 (`--mobile-cta` navy, capped `9+`).
- **`countMobileListingFilters`:** Category section (+1 when dept/subcategory active) plus each offer/price/brand; category still counts alongside offers on a category URL (e.g. Consumables + New arrivals = **2**). Lone category browse (URL dept only, no other filters) stays **0**.

---

## 2026-12-06 — Hydration fix + theme-aware skeletons

- **Hydration (`/shop` body className):** Bootstrap no longer adds `store-mobile-web-doc` to `<body>` (html-only). `suppressHydrationWarning` on `<body>` in root layout. `MobileViewportFix` syncs class on `documentElement` only.
- **Skeletons:** `MobileSkeletons.tsx` — grid card, rail card, search rows, product detail, cart line/bill placeholders. Tokens `--mobile-skeleton-bg` (light) + dark override under `data-store-appearance="dark"`.
- **Wired:** Shop/Deals/Categories grids, empty-cart suggestion rail, `ProductRouteView` (mobile detail skeleton), search suggestions.

---

## 2026-12-06 — Shop / Deals header + filter categories

- **Search:** `MobileTabTitleHeader` — **title | search | cart** on one row (`MobileSearchTrigger` `compact`). Shop/Deals use `search` prop; categories stay in Filter, not header strip.
- **Categories:** Removed `MobileCategoryStrip` from Shop + Deals headers; departments + subcategories live in **Filter → Category** (`MobileShopFilterSheet`: `departments` + `subcategories`, `MobileListingFilters.categoryId`).
- **Deals:** Category filter scopes discounted products via `useCategoryScopeProducts`.

---

## 2026-12-06 — iOS full-width viewport fix

- **Symptom:** On iOS Safari / in-app browsers, store content rendered in a narrow strip on the left while the fixed tab bar stayed full width (miniature layout).
- **Fix:** `mobile-viewport-bootstrap.ts` + `MobileViewportFix.tsx` — enforce `viewport` meta (`device-width`, `minimum-scale=1`), `store-mobile-web-doc` on `html` only, sync `--store-vw` / `--store-vh` from `visualViewport`.
- **CSS:** Full-width chain on phone (`min-width: 0`, `overflow-x: clip`); `.store-desktop-home { display: none }` under shell; `interactiveWidget: overlays-content` in root `viewport` (avoids iOS layout viewport shrink).
- **Files:** `app/(store)/layout.tsx`, `app/layout.tsx`, `app/globals.css`, `lib/store/mobile-viewport-bootstrap.ts`, `components/store/MobileViewportFix.tsx`, `StoreShell.tsx`, `StoreHomePage.tsx`.

---

## 2026-12-05 — Shop, search, theme, tab bar, cart

### Shop (mobile)
- **Removed** category tab screen (`MobileCategoriesTab` not mounted from `ShopPageClient`).
- Default phone `/shop` → `MobileShopListingTab`; `/shop?deals=1` → `MobileDealsTab`.
- **Brand filters hidden:** `SHOW_SHOP_BRAND_FILTERS = false` (`lib/store/shop-filters.ts`) — desktop sidebar, mobile filter sheet, quick chips.
- **Search:** `MobileSearchTrigger` on home + shop/deals; `MobileSearchScreen` rounded field + chrome tokens.

### Tab bar
- Visual parity with native / home screenshot: **navy glass pill** (`--mobile-tab-glass: rgba(10,37,93,0.92)`), **white icons** (23px), **icon-only** tabs (labels sr-only); center column shows **“Deals”** in `white/80`.
- Pill **58px** tall (`MOBILE_TAB_PILL_HEIGHT_PX`), **14px** horizontal inset; Deals FAB **60×60px** orange `#ea580c` (`--mobile-tab-deals-fab`), white ring, raised in outer (`padding-top: 26px`, slot `top: 8px`).
- Footprint: `--mobile-tab-deals-clearance: 26px`.
- Cart tab **toggles** overlay; other tabs call `onCartClose` before navigate; route change closes cart (`MobileStoreTabBar`). Back + Escape close cart. Tab bar `z-index: 140`.

### Cart (`MobileCartScreen`)
- Sits above tab bar (`bottom: var(--mobile-tab-bar-footprint)`); tabs remain visible (`z-150` > cart `z-120`).
- Back header always; `mobile-chrome-*` / `mobile-glass-*` for light+dark.
- Footer: `mobile-cart-footer`, CTAs: `mobile-cart-cta` → `--mobile-cta` (`#0a255d`).
- **Deliver to:** shared `CartDeliverToRow` glass card (empty + filled cart); delivery sheet uses `aboveStoreTabBar` so it does not cover the tab bar (`mobile-delivery-sheet--above-tabs`).

### Appearance
- Account: **System | Light | Dark** segmented (`MobileAppearanceSegmented`), navy active segment.
- Keys: `skynet_theme` (+ cookie); SSR `data-store-appearance` on `<html>`; hydration fix (`suppressHydrationWarning` + bootstrap).

### Files (primary)
- `app/globals.css`, `app/layout.tsx`, `app/(store)/layout.tsx`
- `components/store/MobileStoreTabBar.tsx`, `ShopPageClient.tsx`
- `components/store/mobile/*` (cart, listing, deals, account, search)
- `lib/store/mobile-appearance*.ts`, `shop-filters.ts`, `mobile-chrome.ts`

---

## Template (copy for next entry)

```markdown
## YYYY-MM-DD — Short title
### What changed
### Light/dark verified?
### FE/BE contract touched? (link agent-sync-fe-be.md section)
### Files
```