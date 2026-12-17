# PROGRESS-backend.md — KUKO ALMA backend worktree

Session notes for the backend worktree (`../kukoalma-backend`, branch `backend` created from
`phase-2-storefront-design` at `067af3d`). Front-end work stays in the other session; this log
only covers database, API, checkout logic, admin and email tasks assigned to this session.
`PROGRESS.md` is not edited from this worktree.

## Setup (2026-12-17)

- Worktree created: `git worktree add ../kukoalma-backend -b backend phase-2-storefront-design`.
- `pnpm install --frozen-lockfile` completed (dependencies already cached).
- `.dev.vars` copied from `.dev.vars.example` (all values empty; git-ignored).
- Local D1 seeded with `pnpm db:seed:local`: 20 products, 3 categories, 40 product images,
  27 shipping zones (all fees NULL), 1 setting (`store_name = "KUKO ALMA"`).
- Local R2 images were **not** uploaded in this worktree (local R2 emulation starts empty for
  images; the image route returns 404 until `pnpm images:build && pnpm images:upload:local` is
  run on demand). No front-end files were modified.

## Task 1 — Email (plan §12) — done, gates pass, committed

### What was built

Module `src/server/email/` using Resend's REST API directly (`fetch`, no React rendering, no SDK
in the Worker).

Exports (from `src/server/email/index.ts`):

- `sendOrderEmails(db, env, orderId, options?)` — reads the order, items and settings, sends the
  owner notification (one email per address in `settings.notification_emails`) and the customer
  confirmation (only when `orders.customer_email` is set), writes/updates `email_logs`, and
  **never throws**. Intended to be called by checkout after the order commit, e.g. inside
  `ctx.waitUntil(...)`, never inside the D1 batch. Returns `OrderEmailsResult` with per-recipient
  attempts (`sent` / `failed` / `skipped` / `already_sent`), log ids and provider ids.
- `resendOrderEmails(db, env, orderId, options?)` — admin resend. Sends fresh copies and inserts
  new `email_logs` attempt rows with new Resend idempotency keys (`order-email/resend/<kind>/<logId>`)
  so Resend delivers again; supports `options.kinds` (`"order_owner"` / `"order_customer"`).
  Never throws.
- `createResendSender(apiKey, fetchImpl?)` — `POST https://api.resend.com/emails` with
  `Authorization: Bearer`, JSON `{ from, to: [recipient], subject, html, text, reply_to? }` and
  `Idempotency-Key` header. Surfaces the provider error message (truncated) on non-2xx; never logs
  the API key or message body. Empty API key refuses to call the network.
- `renderOwnerOrderEmail(data)` / `renderCustomerOrderEmail(data)` — typed functions returning
  escaped HTML + plain text. Every dynamic value in HTML is escaped (`escapeHtml`); multi-line
  address/notes become `<br>`. Times are formatted in Africa/Cairo (`formatOrderDate`). Owner
  email includes order number, items, subtotal/discount/shipping/total, customer name, phone,
  email, governorate, city, address, notes, and an admin link
  (`<SITE_URL>/admin/orders/<orderId>`). Customer email includes summary, totals, delivery
  details and the cash-on-delivery note; it never includes the admin link.
- Config helpers: `resolveEmailConfig`, `parseEmailRecipients`, `stagingBlockReason`,
  `adminOrderUrl`, constants `NOTIFICATION_EMAILS_SETTING = "notification_emails"`,
  `STORE_NAME_SETTING = "store_name"`, `UNCONFIGURED_RECIPIENT`.

### Behaviour and safety

- Email logs: existing `pending` rows for the order/kind/recipient (intended to be written by the
  checkout batch in Phase 3) are reused and updated to `sent`/`failed` with `provider_id` and
  `error`. If no pending row exists, `sendOrderEmails` inserts one as `pending` first, then either
  sends or the network path updates it to `sent` or `failed`. Local config errors (missing
  recipient, `EMAIL_FROM`, `RESEND_API_KEY`, staging block) are recorded as failed rows without
  network calls.
- Repeat safety: calling `sendOrderEmails` again after a successful send returns `already_sent`
  and does not re-send or add rows. Normal sends use a stable Resend idempotency key
  `order-email/<kind>/<orderId>/<sha256(recipient).slice(0,32)>` so concurrent duplicate calls are
  deduplicated by Resend within its 24h idempotency window.
- Config failures are per target, not fatal: e.g. missing owner setting still lets the customer
  email send if configured; a failing owner send does not stop the customer send.
- Staging (`APP_ENV=staging`) sends only to addresses in `EMAIL_STAGING_ALLOWLIST`
  (comma/semicolon/newline separated). An empty allow-list blocks everything (fail closed).
- Local behaviour: an empty `RESEND_API_KEY` (as in `.dev.vars.example`) means no Resend request
  is made; logs end up `failed` with `RESEND_API_KEY is not configured`.
  Tests always inject a fake sender (or omit sender to assert no fetch call). No real email was
  sent during this work.
- Preserved conventions for future checkout batch (Phase 3) to write pending rows:
  `kind` is `order_owner` or `order_customer`; `recipient` is one lowercase email per row
  (one owner row per configured owner address); `status = 'pending'`; `order_id` set.
- Logs: no customer data is logged. Only an unexpected outer failure logs
  `console.error("order_email_unexpected_error", { orderId })`. Resend error text is stored in
  `email_logs.error` (admin-only) and truncated to 300 chars.

### Environment variables added (empty in `.dev.vars.example`; types in `src/types/env.d.ts`)

- `RESEND_API_KEY` (secret; empty locally = no send)
- `EMAIL_FROM` (e.g. `KUKO ALMA <orders@send.kukoalma.com>` per plan §12; value is `TODO(owner)`/set per environment)
- `EMAIL_REPLY_TO` (owner inbox; value `TODO(owner)`)
- `EMAIL_STAGING_ALLOWLIST` (staging test addresses; fail closed if empty)
- `SITE_URL` (public origin for email links; defaults to `https://kukoalma.com`; set the staging URL on staging)

No `wrangler.jsonc` secrets/vars were committed (owner values unknown); no DNS records were
touched. Owner to add Resend DNS records (SPF/DKIM, DMARC recommendation) when the Resend account
and sending subdomain exist; no real-domain value has been invented.

### Files changed

- New: `src/server/email/index.ts`, `types.ts`, `config.ts`, `resend.ts`, `templates.ts`, `service.ts`
- New: `tests/db/email.test.ts` (12 tests), `tests/unit/email-config.test.ts` (4),
  `tests/unit/email-templates.test.ts` (5), `tests/unit/email-resend.test.ts` (6),
  `tests/helpers-email.ts`
- Updated: `src/types/env.d.ts` (email env fields), `.dev.vars.example` (empty email entries and comments),
  `tests/helpers.ts` (reset `email_logs` in `seedTestData`), `PROGRESS-backend.md` (this file)

### Gates (2026-12-17, real output)

```
$ pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm format:check

> kukoalma@0.0.0 lint /Users/ahmed/kukoalma-backend
> eslint .

> kukoalma@0.0.0 typecheck /Users/ahmed/kukoalma-backend
> tsc --noEmit

> kukoalma@0.0.0 test /Users/ahmed/kukoalma-backend
> vitest run

 RUN  v4.1.12 /Users/ahmed/kukoalma-backend

 Test Files  16 passed (16)
      Tests  107 passed (107)

> kukoalma@0.0.0 build /Users/ahmed/kukoalma-backend
> next build

▲ Next.js 16.5.3 (Turbopack)
✓ Compiled successfully
✓ Generating static pages using 7 workers (28/28)
Route (app): ○ /, ○ /_not-found, ƒ /api/[[...route]], ○ /icon.png, ƒ /images/[...key],
/product/[slug] (SSG 20 paths), ○ /shop, /shop/[category] (SSG men/women/unisex)

> kukoalma@0.0.0 format:check /Users/ahmed/kukoalma-backend
> prettier --check .
Checking formatting...
All matched files use Prettier code style!
```

### Not verified / limits

- No real Resend account/domain/API key exists yet; live delivery, SPF/DKIM/DMARC inbox placement
  (the Phase 5 acceptance test) cannot be verified. Resend API request/response handling was
  tested only against a fake `fetch` in workerd.
- `sendOrderEmails` is not wired into `POST /api/checkout` (owner will call it after checkout;
  `src/server/services/` and `src/server/routes/checkout.ts` are off-limits here).
- No admin API endpoint calls `resendOrderEmails` yet (admin API comes in task 3 / Phase 4B).
- `[verify]` items from plan §12 that remain unconfirmed against a live account: what Resend's
  test sender (`onboarding@resend.dev`) allows before domain verification, and current daily
  limit/quota responses. Daily-limit suppression logic is not implemented (no other automated
  mail in v1; Resend returns a provider error which is recorded as a failed log).
- `pnpm test:e2e` not run (Playwright browsers not installed in this worktree; e2e gate starts
  Phase 3).

### TODO(owner) for email

- Resend account + verified sending subdomain (e.g. `send.kukoalma.com`), DNS records (SPF, DKIM,
  DMARC recommendation) — owner performs DNS changes.
- `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` values per environment; staging
  `EMAIL_STAGING_ALLOWLIST` and `SITE_URL`; production `SITE_URL` if different.
- Owner/admin email addresses to store in settings key `notification_emails` (comma-separated).
- Confirm Resend test-sender behaviour before domain verification.
