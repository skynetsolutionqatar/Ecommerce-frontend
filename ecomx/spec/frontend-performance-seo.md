# Frontend performance (ecomx)

**Focus:** React Query tuning, code splitting, lazy routes — no SEO extras.

---

## React Query

| Item | Location |
|------|----------|
| `gcTime` 10m, no refetch on focus | `components/QueryProvider.tsx` |
| Catalog `staleTime` 120s (matches backend cache) | `lib/react-query/policy.ts` |
| User/admin query purge on logout & account switch | `store/auth.store.ts` |
| Hooks using policy | `useProducts`, `useCategories`, `useStorefront`, `useCategoryScopeProducts`, `useOrders` |

Cart/checkout: not cached in React Query; stock validated at API on place order.

---

## Code splitting / lazy load

| Chunk | Where |
|-------|--------|
| Search, login, cart, wishlist drawers | `StoreShell.tsx` (`dynamic`, `ssr: false`) |
| Home below-fold sections | `StoreHomePage.tsx` |
| Delivery map | `CheckoutPage`, `DeliveryCheckPanel`, etc. |
| Checkout page | `app/(store)/checkout/page.tsx` |
| Guest activity, cookies, push | `app/(store)/layout.tsx` (`dynamic`, `ssr: false`) |
| Helper | `lib/lazy.ts` — `lazyClient`, `prefetchModules` |

---

## Verify

```bash
cd ecomx && npx tsc --noEmit && npm run build
```