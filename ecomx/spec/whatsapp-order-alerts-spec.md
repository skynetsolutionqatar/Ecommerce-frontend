# WhatsApp order alerts — spec and plan

Status: **implemented on `feat/whatsapp-order-alerts` in both repos (2026-12-16); real delivery not yet tested** (needs the approved template and `WHATSAPP_ORDER_TEMPLATE` on the backend).
Mirrored at `store/spec/whatsapp-order-alerts-spec.md`. Keep both in sync.

## Behaviour
- Each new cash-on-delivery order sends one WhatsApp template message to every enabled recipient of that tenant.
- Sending is in the background and never blocks or fails order placement.
- Recipients: max 5 per tenant, Qatar mobiles only (`^974[3567]\d{7}$`), name label, no duplicates. Enforced by the backend.
- Admin page "Order alerts" (`admin`, `superadmin`): add/remove, on/off switch, test message and last send result per recipient.
- Retry once on Meta 429/5xx. No retry on timeout (Meta may have accepted it, causing a duplicate).
- "Sent" means Meta accepted the message. No webhooks or delivery receipts.
- Out of scope: card payments, cancellation alerts, non-Qatar numbers.

## Template
`skynet_admin_new_order`, category Utility, language `en`, positional variables. Created by the store owner in WhatsApp Manager.

| Var | Value | Rule |
|---|---|---|
| body 1 | order number | |
| body 2 | `deliveryAddress.fullName` | max 60 chars |
| body 3 | `deliveryAddress.phone` | max 30 chars |
| body 4 | `2 × Name, 1 × Name, +3 more` | names shortened, max 300 chars |
| body 5 | `totalAmount` | 2 decimals, no currency |
| body 6 | line1, line2, city, state + Google Maps link if `lat`/`lng` | max 300 chars; shorten the text, never the link |
| button 0 (url) | order `_id` | base `https://store.skynetqatar.com/admin/orders/` |

Every body value: replace newlines/tabs/repeated spaces with one space; never empty (use `-`).

## Backend (`store/src`)
1. `modules/orderAlerts/`: model (one document per tenant: `enabled`, `version`, `recipients[{name, phone}]`, `lastSends{recipientId: {status, at, orderNumber, error, phone}}`), message builder (pure), Meta sender, service, controller, validation, route.
2. API, behind `tenantMiddleware`, `protect`, `authorize(["admin","superadmin"])`: `GET /order-alerts`, `PATCH /order-alerts` (enabled, recipients + version; stale version is 409), `POST /order-alerts/recipients/:id/test` (rate-limited; sample data).
3. Trigger: in `utils/socketEmitter.js` `emitNewOrder`, call the sender before the existing `try` (so a notification failure does not skip it), fire-and-forget with its own catch, only for `cash_on_delivery`.
4. Env: `WHATSAPP_ORDER_TEMPLATE`. Keep it out of `REQUIRED_WHATSAPP_VARS` so a missing value never disables OTP. Unset: page shows "not configured", nothing is sent.
5. Reuse the phone parser and masking from `modules/whatsapp-otp/`. Never log full numbers or the token.
6. `node:test` with mocked `fetch`, written first: builder truncation and sanitising, 5-recipient limit, validation, retry rule, order still succeeds when Meta fails.

## Frontend (`ecomx`)
1. `types/order-alerts.types.ts`, `lib/api/order-alerts.api.ts`, `hooks/useOrderAlerts.ts`.
2. `app/(admin)/admin/order-alerts/page.tsx` (thin) with `components/admin/order-alerts/`, plus a sidebar link.
3. Form validation with Formik + Yup, reusing `lib/whatsapp-otp.ts` phone parsing; Vitest for any new pure logic.
4. Update `spec/architecture.md`, `spec/spec.md`, `spec/agent-sync-fe-be.md`.

## Order of work
Backend message builder and sender → settings API → order trigger → admin page → real send to one handset once the template is approved.
