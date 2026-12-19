<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Cross-repo agent docs (frontend + backend)

| Doc | Use |
|-----|-----|
| [spec/agent-sync-fe-be.md](spec/agent-sync-fe-be.md) | Orders, push, mobile shell rules, feature flags — **update both FE and BE copies** when contracts change |
| [spec/mobile-web-agent-changelog.md](spec/mobile-web-agent-changelog.md) | Dated mobile UI-only notes |

Backend copy: `Ecommerce-Backend/store/spec/agent-sync-fe-be.md`.

Mobile UI: use `mobile-chrome-*` / `mobile-glass-*` on phone layouts; verify **light and dark** after chrome changes.

**Admin panel** (`app/(admin)/admin`, `admin-globals.css`): sidebar width is toggled only via `useUiStore.sidebarCollapsed` on `components/admin/main/Sidebar.tsx` (no hover-expand — avoids layout shake). Theme toggle uses `runAdminThemeTransition` (CSS token cross-fade, not `startViewTransition`).

**Recent cross-repo behavior (details in `spec/agent-sync-fe-be.md`):**
- `/shop` default order = admin-set product `displayOrder` (edited only in the admin product form; list shows it read-only).
- Phone/WhatsApp OTP sign-ups have no email and no default name; customers add them in profile (`isPhoneOnlyAccountEmail` treats empty as phone-only). Backend needs the email-index migration before deploy.
- Login/register hide the Text message (SMS) OTP choice (`SMS_CHOICE_ENABLED=false` in `OtpChannelPicker.tsx`). All UI changes must be mobile responsive (phone width, light and dark).
- `OtpVerifyCard` keeps the number on one line and pads its circle row (the row clips overflow).
- Before any task, read both `CLAUDE.md` and this file; workspace-wide rules live in `/Users/junairpt/SKYNET/CLAUDE.md` (not in git).
