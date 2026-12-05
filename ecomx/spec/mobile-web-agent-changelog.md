# Mobile web UI — agent changelog

Track incremental mobile storefront (`store-shell--mobile-web`) changes.  
**Cross-repo contracts:** [`agent-sync-fe-be.md`](./agent-sync-fe-be.md).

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