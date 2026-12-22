# Mapbox Delivery Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Leaflet delivery map and the area-DB search with Mapbox GL JS and the Mapbox Search Box widget. The customer finds their location, the backend checks delivery, and the customer types the street address by hand.

**Architecture:**
- The browser talks to Mapbox directly with a URL-restricted public token.
  - `DeliveryMapPicker` is rewritten on `mapbox-gl`. It keeps one map per mount, a draggable pin, the store radius circle and a Street/Satellite toggle.
  - A new `PlaceSearchInput` wraps `@mapbox/search-js-react` `<SearchBox>` and replaces `LocationAreaSearchInput` on all four screens.
- Delivery is still decided only by backend `GET /locations/validate?lat&lng`, which also returns the area and district.
- The backend code does not change.

**Tech Stack:** Next 16.2.9, React 19.2.4, TypeScript strict, Tailwind v4, `mapbox-gl` ^3, `@mapbox/search-js-react` ^1.6, Vitest (node env).

**Spec:** the decisions record in memory `mapbox-migration-plan` (decided 2026-12-22). This plan restates every decision it needs.

## Global Constraints

- **Geocoding is temporary only.** Persist only the pin's `lat`/`lng`. Never copy Mapbox result text into `line1`, `line2` or `city`, or into any saved field.
- **A search result only moves the pin.** The saved coordinate is the pin position after `/locations/validate`.
- **Token:** `NEXT_PUBLIC_MAPBOX_TOKEN`, a public `pk.` token. Any value not starting with `pk.` is treated as missing. Never log or print it.
- **Search options:** `country: "QA"`, `language: "en"`, `bbox: [50.7, 24.45, 51.7, 26.25]` (matches backend `QATAR_BOUNDS`), `proximity` = store origin when known, `limit: 8`.
- **Map styles:** Street `mapbox://styles/mapbox/streets-v12`, Satellite `mapbox://styles/mapbox/satellite-streets-v12`.
- **Map lifetime:** one `mapboxgl.Map` per component mount, because each Map construction is a billed load. Prop changes update the existing map and never rebuild it.
- **Lazy loading:** `mapbox-gl` and the search widget load only in the browser, via `next/dynamic` with `ssr: false`.
- **Brand colour:** `Colors.base_color` (`#0a255dff`) from `lib/theme.ts`. Don't add new hard-coded brand hex values.
- **Dark appearance:** comes from `html[data-store-appearance="dark"]`.
- **Fallback copy (exact):**
  - Map: "Map is unavailable right now. Use your location instead."
  - Search: "Search is unavailable right now. Use the map or your location."
- **No backend code changes.** The backend endpoints `/locations/search` and `/locations/check-delivery` stay in place and are documented as unused by the storefront.
- **Admin store-origin geocode** stays on Nominatim and is out of scope.
- **Mobile:** every UI change must work at phone width with no horizontal scroll, in light and dark. Check the `mobile-chrome-*` shell.
- **Commits:** branch `mapbox-implementation` in both repos, `feat:`/`fix:` prefixes, one commit per task. Approving this plan authorises those commits. Nothing is pushed.
- **Checks per task:** `npm test`, `npm run lint`, `npx tsc --noEmit`. Run `npm run build` at Task 9.

## Decisions to confirm at approval

- **D1 Saved addresses without coordinates.** Older saved addresses may have an area name but no `lat`/`lng`. Today checkout resolves them by name with `/check-delivery`, which is being removed. **Proposed:** show "Pin your exact delivery location to continue." The customer searches or pins, and Step 1 is blocked until `mapLat`/`mapLng` exist. Orders already require `lat`/`lng` in the backend.
- **D2 Product-page Check with typed text but no pick.** **Proposed:** show "Choose a suggestion or pick a point on the map." and make no API call.
- **D3 Map touch gestures.** **Proposed:** keep one-finger pan, as Leaflet does today (`cooperativeGestures: false`). The alternative is two-finger pan with a hint overlay, which stops the page scroll being captured but is less familiar.
- **D4 Store circle on the product page.** Today the product-page map shows no store circle. **Proposed:** keep that, and don't add a delivery-settings fetch to product pages.

## Review Focus

1. **Saved address without coordinates (D1).** The customer must not reach payment without a pin. Pinned by a test in Task 6.
2. **Satellite toggle wipes custom layers.** `map.setStyle` removes the radius circle source and layers, so they must be re-added on `style.load`. DOM markers survive. Pinned by a manual step in Task 3.
3. **Map created while hidden or animating** (the "Pick on map" toggle, the mobile bottom sheet) has zero size. A `ResizeObserver` must call `map.resize()`. Pinned by a manual step in Task 3.
4. **Token missing, wrong, or blocked by URL restriction.** This includes `127.0.0.1` versus `localhost`, and any native-app WebView whose referrer is not the storefront domain. Expect the fallback copy, and "Use my location" still works. Pinned by unit tests in Task 1 and manual steps in Tasks 3 and 4.
5. **Phone-width search inside the mobile delivery sheet.** The widget's suggestion list must sit above the sheet, not be clipped, and stay visible with the on-screen keyboard open. Pinned by a manual step in Task 5.

---

## Dependency map

```
T1 setup ──┬─> T2 geo helpers ──┬─> T3 map picker ──┐
           │                    └─> T4 search input ┼─> T5 product panel ─┐
           │                                        ├─> T6 checkout ──────┼─> T8 cleanup ─> T9 docs + verification
           │                                        └─> T7 address form ──┘
```

T3 and T4 can run in parallel, and so can T5, T6 and T7. T8 needs all three screens migrated.

---

### Task 1: Dependencies, env, CSP, token helper

**Files:**
- Modify: `package.json`, `package-lock.json` (add `mapbox-gl`, `@mapbox/search-js-react`; keep `leaflet` until T8)
- Modify: `.env.example`: add, under a `# Mapbox` comment, `NEXT_PUBLIC_MAPBOX_TOKEN=` with the note "Public pk. token, URL-restricted. Never an sk. token."
- Modify: `next.config.ts`:
  - `connect-src` += `https://api.mapbox.com https://events.mapbox.com`
  - Change the `img-src` comment "OpenStreetMap tiles" to "Mapbox tiles"
- Create: `lib/store/mapbox-config.ts`
- Test: `tests/unit/mapbox-config.test.ts`

**Interfaces:**
- Produces:
  - `MAPBOX_STYLES: { street: string; satellite: string }`
  - `type MapStyleKey = keyof typeof MAPBOX_STYLES`
  - `QATAR_BBOX: [number, number, number, number]`
  - `getMapboxToken(raw?: string): string | null`. The default argument is `process.env.NEXT_PUBLIC_MAPBOX_TOKEN`, written literally so Next inlines it.

- [ ] **Step 1: Install the two packages:** `npm i mapbox-gl @mapbox/search-js-react`. Expected: both are in `dependencies`. `npm ls react` shows no peer errors.
- [ ] **Step 2: Write the failing test**

```ts
describe("getMapboxToken", () => {
  it("returns a trimmed pk token", () => expect(getMapboxToken("  pk.abc  ")).toBe("pk.abc"));
  it("rejects a secret token", () => expect(getMapboxToken("sk.abc")).toBeNull());
  it("treats empty or blank as null", () => {
    expect(getMapboxToken("")).toBeNull();
    expect(getMapboxToken("   ")).toBeNull();
  });
});
describe("mapbox constants", () => {
  it("uses the backend Qatar bounds as [minLng, minLat, maxLng, maxLat]", () =>
    expect(QATAR_BBOX).toEqual([50.7, 24.45, 51.7, 26.25]));
  it("pins the two styles", () =>
    expect(MAPBOX_STYLES).toEqual({
      street: "mapbox://styles/mapbox/streets-v12",
      satellite: "mapbox://styles/mapbox/satellite-streets-v12",
    }));
});
```

- [ ] **Step 3: Run it.** `npx vitest run tests/unit/mapbox-config.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 4: Implement `lib/store/mapbox-config.ts`.** Use the exports above. The tests always pass a string, so they never read the real token from the environment (passing `undefined` would fall through to the default and read it).
- [ ] **Step 5: Run it again.** Expected: PASS. Then run `npm test`, `npm run lint` and `npx tsc --noEmit`. Expected: green.
- [ ] **Step 6: Commit** `feat: add mapbox deps, token helper and CSP hosts`

**Acceptance:**
- Tests are green.
- The CSP string contains both Mapbox hosts.
- `.env.example` documents the variable.
- No token value appears anywhere in git.

---

### Task 2: Pure geo helpers

**Files:**
- Create: `lib/store/mapbox-geo.ts`
- Test: `tests/unit/mapbox-geo.test.ts`

**Interfaces:**
- Consumes: `QATAR_BBOX` (T1).
- Produces:
  - `circlePolygon(center: { lat: number; lng: number }, radiusKm: number, steps?: number): GeoJSON.Feature<GeoJSON.Polygon>`. The default for `steps` is 64.
  - `buildSearchBoxOptions(origin?: { lat: number; lng: number }): { country: "QA"; language: "en"; bbox: [number, number, number, number]; limit: 8; proximity?: [number, number] }`. `proximity` is `[lng, lat]`.
  - `coordsFromRetrieve(res: { features?: Array<{ geometry?: { coordinates?: unknown }; properties?: { name?: string; full_address?: string } }> }): { lat: number; lng: number; label: string } | null`

- [ ] **Step 1: Write the failing tests**

```ts
describe("circlePolygon", () => {
  const c = { lat: 25.2854, lng: 51.531 };
  const ring = circlePolygon(c, 20).geometry.coordinates[0];
  it("is closed with steps + 1 points", () => {
    expect(ring).toHaveLength(65);
    expect(ring[0]).toEqual(ring[64]);
  });
  it("puts every vertex ~radius away (within 1%)", () => {
    for (const [lng, lat] of ring) expect(Math.abs(haversineKm(c, { lat, lng }) - 20)).toBeLessThan(0.2);
  });
});
describe("buildSearchBoxOptions", () => {
  it("restricts to Qatar in English", () =>
    expect(buildSearchBoxOptions()).toEqual({ country: "QA", language: "en", bbox: [50.7, 24.45, 51.7, 26.25], limit: 8 }));
  it("biases toward the store as [lng, lat]", () =>
    expect(buildSearchBoxOptions({ lat: 25.3, lng: 51.5 }).proximity).toEqual([51.5, 25.3]));
});
describe("coordsFromRetrieve", () => {
  it("swaps GeoJSON [lng, lat] and uses the name as label", () =>
    expect(coordsFromRetrieve({ features: [{ geometry: { coordinates: [51.53, 25.28] }, properties: { name: "Villaggio Mall" } }] }))
      .toEqual({ lat: 25.28, lng: 51.53, label: "Villaggio Mall" }));
  it("falls back to full_address, then empty", () =>
    expect(coordsFromRetrieve({ features: [{ geometry: { coordinates: [51.5, 25.3] }, properties: { full_address: "Doha, Qatar" } }] })?.label).toBe("Doha, Qatar"));
  it("returns null for no features or non-numeric coordinates", () => {
    expect(coordsFromRetrieve({ features: [] })).toBeNull();
    expect(coordsFromRetrieve({ features: [{ geometry: { coordinates: ["x", 1] } }] })).toBeNull();
    expect(coordsFromRetrieve({})).toBeNull();
  });
});
```

`haversineKm` is a small local function inside the test file, not an import.

- [ ] **Step 2: Run it.** `npx vitest run tests/unit/mapbox-geo.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `lib/store/mapbox-geo.ts`.** `circlePolygon` uses an equirectangular offset per bearing:
  - `dLat = r / 110.574`
  - `dLng = r / (111.32 · cos(lat))`
  - Close the ring by pushing the first point again.

  No turf dependency.
- [ ] **Step 4: Run it again.** Expected: PASS. Then run `npm test`, lint and tsc. Expected: green.
- [ ] **Step 5: Commit** `feat: add mapbox geo helpers (radius circle, search options, retrieve mapping)`

**Acceptance:** all listed tests are green, and the module imports nothing from `mapbox-gl` or React.

---

### Task 3: Rewrite `DeliveryMapPicker` on mapbox-gl

**Files:**
- Modify: `components/store/DeliveryMapPicker.tsx` (full rewrite)
- Modify the callers' props only (drop `countryId` and `districtName`): `components/CheckoutPage.tsx`, `components/store/mobile/MobileCheckoutView.tsx`, `components/store/CustomerAddressForm.tsx`, `components/store/DeliveryCheckPanel.tsx`

**Interfaces:**
- Consumes: `getMapboxToken`, `MAPBOX_STYLES`, `MapStyleKey` (T1); `circlePolygon` (T2).
- Produces:
  - Default export `DeliveryMapPicker(props: { lat: number | null; lng: number | null; districtId?: string; storeOrigin?: StoreMapOrigin; onPick: (lat: number, lng: number) => void })`
  - `StoreMapOrigin` (unchanged)
  - The picker no longer contains a search box.

- [ ] **Step 1: Build the map once per mount.** The setup is an effect with empty dependencies.
  - Load the library with `import("mapbox-gl")`, plus `import "mapbox-gl/dist/mapbox-gl.css"`.
  - Center and zoom come from `storeOrigin` (zoom 11), else `DISTRICT_MAP_CENTERS[districtId]`, else `MAP_DEFAULT_CENTER` (zoom 11).
  - Map options: `language: "en"`, `cooperativeGestures: false` (D3).
  - Add a `NavigationControl` at bottom-right. Keep the Mapbox logo and attribution, which the Mapbox terms require.
  - Cleanup calls `map.remove()`.
- [ ] **Step 2: Add the pin.** Use one `mapboxgl.Marker({ draggable: true, color: Colors.base_color })`.
  - **Map click:** move the marker, then `onPick(lat, lng)`.
  - **Marker `dragend`:** `onPick(lat, lng)`, once per drag only.
  - **`lat`/`lng` prop change:** move the marker and `easeTo` zoom `max(current, 14)`. Do not call `onPick`.
- [ ] **Step 3: Add the store circle.** When `storeOrigin` is set:
  - Add a GeoJSON source `store-radius` from `circlePolygon`.
  - Add a fill layer (opacity 0.07) and a line layer (width 2), both in `Colors.base_color`.
  - Add a small DOM marker at the origin with `title={label ?? "Store"}`.
  - Put the circle logic in one `addStoreLayers(map)` function, called on the first `load` and on every `style.load`.
  - When the origin values change, update the source data. Don't rebuild the map.
- [ ] **Step 4: Add the Street/Satellite toggle.** It's a two-button segmented control at top-left, with each button at least 44 px tall on phones. It calls `map.setStyle(MAPBOX_STYLES[key])`.
- [ ] **Step 5: Handle resizing and the fallback.**
  - A `ResizeObserver` on the container calls `map.resize()`.
  - If `getMapboxToken()` is null, or the map fires `error` before `load`, render the map fallback copy instead of the map. The parents' "Use my location" buttons are unaffected.
- [ ] **Step 6: Remove the old internals.** Delete the internal search UI, the `searchAreas` import, the Leaflet imports and the marker PNG imports. Update the four callers' props.
- [ ] **Step 7: Run the checks.** `npm test`, `npm run lint`, `npx tsc --noEmit`. Expected: green.
- [ ] **Step 8: Check by hand in dev** (`npm run dev`, dev token set) on checkout at 390, 768 and 1440 px:
  - The map renders.
  - A tap places the pin. A drag fires exactly one `/locations/validate` request (Network tab).
  - Switching to Satellite and back still shows the circle and pin (Review Focus 2).
  - Opening "Pick on map" after the page loads shows a full-size map (Review Focus 3).
  - Network shows exactly one map load per open: one style request on open, none on pan or zoom.
  - The console has no CSP violations.
  - With the token removed from `.env` and dev restarted, the fallback copy appears (Review Focus 4).
- [ ] **Step 9: Commit** `feat: rebuild delivery map picker on mapbox-gl`

**Acceptance:**
- The props interface is as above, and all four screens compile.
- Step 8 passes in light and dark.

---

### Task 4: `PlaceSearchInput` (Mapbox SearchBox wrapper)

**Files:**
- Create: `components/store/PlaceSearchInputClient.tsx` (the widget)
- Create: `components/store/PlaceSearchInput.tsx` (a `next/dynamic` wrapper, `ssr: false`, with a plain disabled input as the loading placeholder)
- Create: `lib/store/mapbox-search-theme.ts`

**Interfaces:**
- Consumes: `getMapboxToken` (T1); `buildSearchBoxOptions`, `coordsFromRetrieve` (T2).
- Produces:

```ts
export interface PickedPlace { lat: number; lng: number; label: string }
export interface PlaceSearchInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onPick: (place: PickedPlace) => void;
  onClear?: () => void;
  origin?: { lat: number; lng: number };
  placeholder?: string; // default "Search building, landmark or area"
  className?: string;
}
```

Also `searchBoxTheme(appearance: "light" | "dark")`, which returns the widget's `theme` object, with `colorPrimary` set to `Colors.base_color`.

- [ ] **Step 1: Wrap the widget.** Render `<SearchBox>` with:
  - `accessToken={getMapboxToken()}`
  - `options={buildSearchBoxOptions(origin)}`
  - controlled `value` and `onChange`
  - `onRetrieve`, which calls `coordsFromRetrieve` and, if the result isn't null, calls `onPick`

  Don't pass `map` or `marker` (only our pin exists). Enter without a selected suggestion does nothing, which is the widget's default.
- [ ] **Step 2: Theme it.** Read `document.documentElement.dataset.storeAppearance` on mount and follow changes with a `MutationObserver`. Pass `searchBoxTheme(appearance)`. The input font, radius and border should match the surrounding fields.
- [ ] **Step 3: Add the fallback.** If the token is null, render a disabled input with the search fallback copy as its placeholder.
- [ ] **Step 4: Run the checks.** `npm test`, `npm run lint`, `npx tsc --noEmit`. Expected: green.
- [ ] **Step 5: Commit** `feat: add Mapbox place search input`

**Acceptance:**
- It compiles.
- It's used by no screen yet. T5 to T7 wire it in and verify it.

---

### Task 5: Product-page delivery check (`DeliveryCheckPanel`)

**Files:**
- Modify: `components/store/DeliveryCheckPanel.tsx` (used by `ProductPurchasePanel` and `MobileDeliveryAreaSheet`)

**Interfaces:**
- Consumes: `PlaceSearchInput` / `PickedPlace` (T4); `DeliveryMapPicker` (T3).
- Produces: no new exports.

- [ ] **Step 1: Swap the search.** Replace `LocationAreaSearchInput` with `PlaceSearchInput`. On `onPick({ lat, lng })`, run the same flow `handleMapPick` runs now: set the pin, then `/locations/validate`, then `applyResult`. `applyResult` keeps writing the area label from `/validate` into the field, and `persistDeliveryCheckResult` is unchanged.
- [ ] **Step 2: Drop the name-based check.** Remove `useCheckDeliveryMutation`. In `handleCheck`, with no pin, show D2's copy and make no request.
- [ ] **Step 3: Run the checks.** `npm test`, lint, tsc. Expected: green.
- [ ] **Step 4: Check by hand** at 390, 768 and 1440 px, light and dark:
  - Search "Villaggio", pick it, and a deliverable or not message appears. The field shows the area label from `/validate`.
  - Reload the product page and the result persists, then carries into `/checkout`.
  - In the mobile delivery sheet, the suggestion list sits above the sheet, isn't clipped, and stays usable with the keyboard open (Review Focus 5).
- [ ] **Step 5: Commit** `feat: use Mapbox search in product delivery check`

**Acceptance:**
- No calls to `/locations/search` or `/locations/check-delivery` come from this component (Network tab).
- Step 4 passes.

---

### Task 6: Checkout (desktop `CheckoutPage` + `MobileCheckoutView`)

**Files:**
- Modify: `components/CheckoutPage.tsx`
- Modify: `components/store/mobile/MobileCheckoutView.tsx` (`onLocationSelect` prop becomes `(place: PickedPlace) => void`)
- Modify: `lib/store/customer-address-checkout.ts` (only if needed for D1)
- Test: `tests/unit/customer-address-checkout.test.ts` (add a case)

**Interfaces:**
- Consumes: `PlaceSearchInput` / `PickedPlace` (T4); `DeliveryMapPicker` (T3).
- Produces: `MobileCheckoutView` prop `onLocationSelect: (place: PickedPlace) => void`.

- [ ] **Step 1: Write the failing test (D1).** In `customer-address-checkout.test.ts`, mapping a saved address that has an area name but no `lat`/`lng` must yield `mapLat: null`, `mapLng: null` and `locationMode: "list"`. If that already passes, keep it as a regression test and note that in the commit.
- [ ] **Step 2: Swap the search.**
  - Replace both `LocationAreaSearchInput` uses with `PlaceSearchInput`, passing `origin` from `deliverySettings` when loaded.
  - The pick handler calls the existing `handleMapPick(lat, lng)`.
  - Remove `handleAreaSelect`, `handleLocationBlur`'s query path, `useCheckDeliveryMutation` and the `query` branch of `runDeliveryValidation`.
- [ ] **Step 3: Apply D1.**
  - When a saved address restores without coordinates, set `deliveryStatus` to not deliverable with the message "Pin your exact delivery location to continue."
  - `validateStep1` errors on `areaId` with the same copy when `form.mapLat == null`.
- [ ] **Step 4: Run the checks.** `npm test` (new test green), lint, tsc.
- [ ] **Step 5: Check by hand.** Run the checkout items from the `CLAUDE.md` manual checklist at 390, 768 and 1440 px, light and dark, plus:
  - Search, then pick, then the quote appears.
  - Drag the pin and the quote updates.
  - A saved address with coordinates restores and validates by itself.
  - A saved address without coordinates shows the D1 copy and blocks Continue until pinned.
  - A COD order places, and `/orders/[id]` shows the typed `line1`.
- [ ] **Step 6: Commit** `feat: use Mapbox search and pin-only delivery check at checkout`

**Acceptance:**
- No calls to `/locations/search` or `/locations/check-delivery` from checkout.
- The D1 behaviour works.
- The manual checklist passes.

---

### Task 7: Account address form (`CustomerAddressForm`)

**Files:**
- Modify: `components/store/CustomerAddressForm.tsx`

**Interfaces:**
- Consumes: `PlaceSearchInput` / `PickedPlace` (T4); `DeliveryMapPicker` (T3).
- Produces: none.

- [ ] **Step 1: Swap the search.** Replace `LocationAreaSearchInput` with `PlaceSearchInput`, with `onPick` calling `handleMapPick`. Remove `checkDeliveryRef` and the query branch of `runDeliveryCheck`, which becomes coordinates-only.
- [ ] **Step 2: Require a pin.** In `validate()`, replace `!locationQuery.trim() && mapLat == null` with `mapLat == null || mapLng == null`, with the error "Pin your exact delivery location to continue." Editing an existing address that has no coordinates shows the same message until it's pinned.
- [ ] **Step 3: Run the checks.** `npm test`, lint, tsc. Expected: green.
- [ ] **Step 4: Check by hand** on the account page at 390 and 1440 px, light and dark. Add an address via search, edit one by dragging the pin, save, and reload. `line1` is exactly what was typed, and the pin coordinates were saved.
- [ ] **Step 5: Commit** `feat: use Mapbox search in account address form`

**Acceptance:**
- No calls to `/locations/check-delivery` from the account page.
- Step 4 passes.

---

### Task 8: Remove Leaflet and the area-search code

**Files:**
- Create: `lib/store/location-label.ts` (move `formatAreaSearchLabel` here, unchanged)
- Modify: `lib/store/customer-address-checkout.ts` and every other importer of `formatAreaSearchLabel` (`grep -rn formatAreaSearchLabel`)
- Delete: `components/store/LocationAreaSearchInput.tsx`, `lib/store/map-basemap.ts`
- Modify: `lib/api/location.api.ts` (remove `searchAreas`, `checkDelivery` and their wrappers), `hooks/useLocations.ts` (remove `useCheckDeliveryMutation`), `types/location.types.ts` (remove `ApiAreaSearchResult` if nothing else uses it)
- Modify: `package.json`, `package-lock.json` (`npm rm leaflet @types/leaflet`)

**Interfaces:** produces `formatAreaSearchLabel(area: { name: string; districtName?: string }): string` from `@/lib/store/location-label`.

- [ ] **Step 1: Move `formatAreaSearchLabel`** and update its importers. Run `npx vitest run tests/unit/customer-address-checkout.test.ts`. Expected: PASS.
- [ ] **Step 2: Delete and uninstall.** Delete the files, remove the functions, and uninstall Leaflet.
- [ ] **Step 3: Check that nothing is left.** `grep -rni "leaflet\|searchAreas\|checkDelivery\|LocationAreaSearchInput" --include=*.ts --include=*.tsx --exclude-dir=node_modules --exclude-dir=.next .`. Expected: no matches.
- [ ] **Step 4: Run the checks.** `npm test`, lint, tsc. Expected: green.
- [ ] **Step 5: Commit** `feat: remove Leaflet and area-name search`

**Acceptance:** the grep is empty, everything is green, and `package.json` has no Leaflet packages.

---

### Task 9: Docs and full verification

**Files:**
- Frontend:
  - `spec/architecture.md`: the Maps row becomes "Mapbox GL JS 3 + Search Box (`@mapbox/search-js-react`)".
  - `spec/architecture.md` §API: drop `/search` and `/check-delivery` from the location list, and describe `DeliveryMapPicker` and `PlaceSearchInput`.
  - `spec/architecture.md` env section: `NEXT_PUBLIC_MAPBOX_TOKEN`.
  - `spec/spec.md`: delivery check and checkout location behaviour, temporary-geocoding rule, D1 copy.
  - `spec/agent-sync-fe-be.md`: storefront no longer calls `/locations/search` or `/locations/check-delivery`.
  - `spec/mobile-web-agent-changelog.md`: a dated 2026-12-22 entry.
- Backend repo (`Ecommerce-Backend/store`, branch `mapbox-implementation`):
  - `spec/agent-sync-fe-be.md`: the same note.
  - `spec/spec.md`: mark the two endpoints as unused by the storefront, and keep Nominatim for the admin geocode.

- [ ] **Step 1: Write the doc changes** above in both repos.
- [ ] **Step 2: Run the full gate in the frontend:** `npm test && npm run lint && npm run build`. Expected: all pass.
- [ ] **Step 3: Run the manual regression checklist** from `CLAUDE.md` (cart, Buy now, checkout, orders, auth, layout). Run it against a non-production tenant with fake data, at 390, 768 and 1440 px, light and dark. Confirm:
  - The console has no CSP violations.
  - Each map open makes one map load.
- [ ] **Step 4: Commit** `docs: document Mapbox delivery map` in each repo.

**Acceptance:**
- Build is green.
- The checklist passes.
- Both repos' specs describe the new behaviour.
- Nothing is pushed until you ask.
