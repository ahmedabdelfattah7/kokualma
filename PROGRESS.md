# PROGRESS.md — KUKO ALMA

Last updated: 2026-12-17

## Current phase

**Phase 0 — Foundations and feasibility (local part done; staging deploy + CPU metrics BLOCKED on owner preflight).**

Phase 0 is not marked complete: the staging deploy on `workers.dev` and the 50+ request CPU-time measurements from Cloudflare metrics require the owner's Cloudflare account and R2 decision (see Blockers). Per §0 rule 11, work stopped at that gate.

## Done (Phase 0)

- Git repo initialised locally on `main` (no remote yet — owner preflight #3).
- Next.js 16.5.3 (App Router) + React 19.3.1 + TypeScript 5.9.3 strict; Tailwind CSS v4.3.5 with CSS-variable design tokens (`src/app/globals.css`) for the §6 palette and type roles; `next/font` Fraunces + Manrope + IBM Plex Sans Arabic.
- `@opennextjs/cloudflare` 1.21.1 with `open-next.config.ts`: R2 incremental cache + D1 Next-mode tag cache, no Durable Object queue (verified from OpenNext docs: queue is only needed for time-based revalidation, which this project does not use), no regional cache / cache purge yet.
- `wrangler.jsonc`: local (default, never deployed) + `staging` environment. Local bindings: `DB`, `NEXT_TAG_CACHE_D1` (same database — one D1 per environment), `NEXT_INC_CACHE_R2_BUCKET`, `ASSETS`, `WORKER_SELF_REFERENCE`. Staging D1 ID and bucket names are placeholders marked `TODO_OWNER_STAGING_D1_ID`. Production environment deliberately not created (Phase 7).
- Drizzle schema for all §8 tables with FKs, UNIQUEs and CHECK constraints (including `stock >= 0`, price/sale-price checks, coupon used-count checks, order status check) plus the OpenNext `revalidations` table (`revalidatedAt` camelCase as required by `d1-next-tag-cache`). Migration generated: `drizzle/0000_tired_shard.sql`.
- Hono API mounted at `/api/*` via `src/app/api/[[...route]]/route.ts`: `GET /api/health`, `POST /api/checkout` (Phase 0 prototype), `POST /api/prototype/revalidate` (token-protected prototype). JSON error envelope `{ error: { code, message } }`, no stack traces, logs only error names.
- Shared libs: integer-piaster money (`src/lib/money.ts`), Egyptian phone normalisation (`src/lib/phone.ts`), ULID/public-token/SHA-256 helpers (`src/lib/ids.ts`), checkout Zod schemas + duplicate-line merge + limits (`src/lib/schemas/checkout.ts`), pure totals (`src/lib/totals.ts`).
- Checkout prototype (`src/server/services/checkout.ts`): Zod validation, idempotency lookup before side effects (same hash -> existing order, different hash -> 409), server-side price/zone/settings reads, `expectedTotal` check -> 409 with fresh quote, one `db.batch()` with the CHECK-violation stock guard (`ELSE -1`), counter increment, order + items insert, unique-key race re-read, friendly constraint mapping. Turnstile, rate limiting, coupons, email_logs rows, confirmation page and revalidate-on-zero are Phase 3/5 work (not done).
- Prototype storefront page (`src/app/(store)/page.tsx`): reads D1 through `unstable_cache` with tag `products` (no time-based revalidation), renders tokens/fonts. Real design is Phase 2.
- Tests: 6 files / 50 tests, all running in workerd via `@cloudflare/vitest-plugin` with a real local D1 and the generated migration. Unit: money, phone, totals, checkout schema/merge. DB/API: order batch write, double submit, idempotency conflict, price change, inactive product, rollback when one line fails, two concurrent orders for the last unit (one wins, one `OUT_OF_STOCK`), free-shipping threshold, null-fee/inactive zone, invalid phone, health/error envelope/validation, revalidate token fail-closed.
- Playwright config + smoke spec skeleton (`tests/e2e/smoke.spec.ts`). Browsers not installed and E2E not run yet (not a gate until Phase 3).
- `.dev.vars.example` (empty values), git-ignored `.dev.vars` for local dev, `.gitignore`, ESLint 9 flat config, Prettier, `AGENTS.md`, `PROGRESS.md`, `KUKOALMA_AGENT_PLAN.md`.

### Local prototype evidence (OpenNext preview, wrangler dev on :8787, local D1/R2)

- (a)/(b) First `GET /` returned 3 products from D1 and rendered `cachedAt = 2026-12-17T17:58:40.223Z`; repeated requests returned the same `cachedAt` (cache hit).
- (c) `POST /api/checkout` (TEST Primal x1, Cairo fee EGP 50) -> `201 {"orderNumber":"KA-1001","publicToken":"55769b4c…","total":65000,"replayed":false}`; same idempotency key replayed -> `200 … "replayed":true`; stock, counter and order rows written.
- (d) Updated `products.name` directly in local D1 -> page still served old cached value; `POST /api/prototype/revalidate` with token -> `200 {"revalidated":true,"tag":"products"}`; next `GET /` rendered `TEST Primal Renamed` with new `cachedAt = 2026-12-17T17:58:47.041Z`, and the following request kept that timestamp (re-cached).
- Local preview was stopped afterwards. No remote deploy was attempted.

### Gates (2026-12-17, real output)

```
$ pnpm lint && pnpm typecheck && pnpm test && pnpm build

> kukoalma@0.0.0 lint /Users/ahmed/kukoalma
> eslint .


> kukoalma@0.0.0 typecheck /Users/ahmed/kukoalma
> tsc --noEmit


> kukoalma@0.0.0 test /Users/ahmed/kukoalma
> vitest run

 RUN  v4.1.12 /Users/ahmed/kukoalma

 Test Files  6 passed (6)
      Tests  50 passed (50)
   Start at  19:59:49
   Duration  2.93s (transform 1.51s, setup 258ms, import 4.81s, tests 121ms, environment 0ms)

> kukoalma@0.0.0 build /Users/ahmed/kukoalma
> next build

▲ Next.js 16.5.3 (Turbopack)
⚠ Warning: Next.js ignored package-lock.json in /Users/ahmed because it is outside the current Git repository (/Users/ahmed/kukoalma).
 To use this directory, set `turbopack.root` in your Next.js config.

✓ Running next.config.ts took 669ms
Using secrets defined in .dev.vars

  Creating an optimized production build ...
✓ Compiled successfully in 1143ms
  Running TypeScript ...
  Finished TypeScript in 2.4s ...
  Collecting page data using 5 workers ...
  Generating static pages using 5 workers (0/2) ...
✓ Generating static pages (2/2) in 54ms
  Finalizing page optimization ...

Route (app)
┌ ƒ /
├ ○ /_not-found
└ ƒ /api/[[...route]]

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

`pnpm format:check` also passes. `opennextjs-cloudflare build` succeeds and produced `.open-next/worker.js`.

## Blockers (owner preflight — §4, not confirmed)

1. **Cloudflare account + login**: run `pnpm wrangler login` on this build machine (owner action). Needed for staging D1/R2 creation, deploy to `kukoalma-staging.<subdomain>.workers.dev`, and the 50+ request CPU metrics.
2. **R2 activation decision** (§3.4): R2 may require a payment method; owner decides. Without it, staging incremental cache and image storage cannot work.
3. **Private Git repository** (or confirm local Git only). A local repo exists on `main`; no remote configured and nothing pushed.
4. **Where kukoalma.com DNS and mailboxes are hosted today** (needed for Phase 7 cutover planning).
5. **Admin auth choice** (§3.2/§16, needed by end of Phase 0): accept Cloudflare Access (recommended) or approve Workers Paid $5/month for password login.
6. Later: Resend account (Phase 5), Zero Trust setup (Phase 4A).

## Not done / not verified in Phase 0

- Staging deploy and staging URL: not done (blocked by 1–2).
- CPU time per request for (a)–(c) over ≥ 50 requests, median and worst vs 10 ms, from Cloudflare metrics: not measured (requires deployed staging). Local preview timings are not a substitute and are not reported as such.
- `pnpm test:e2e`: not run (Playwright browsers not installed; E2E is a gate from Phase 3). Smoke spec exists.
- Checkout prototype excludes Turnstile, rate limiting, coupons, `email_logs` pending rows, cancel/restore flow and revalidation when stock hits 0 — scheduled for Phases 3–5.
- `[verify]` items from the plan (D1/R2/Resend free-tier numbers, Access free-plan limits, `r2.dev` production suitability, Workers rate-limit binding availability, Resend test sender/idempotency keys) are still unverified.
- Security headers: X-Content-Type-Options, Referrer-Policy, X-Frame-Options DENY, Permissions-Policy added; full CSP (incl. frame-ancestors) deferred to Phase 7 hardening.
- Lighthouse, screenshots: Phase 2.

## Decisions

- **Node 24 required**: Homebrew Node 23.4.0 broke Wrangler's `undici@8.13.1` (and Vitest 5 requires Node 22/24); installed `node@24` (24.24.0) via Homebrew and linked it as default. pnpm 10.20.0 installed globally (corepack shim was broken).
- **Vitest plugin**: `@cloudflare/vitest-pool-workers` is deprecated/renamed; used `@cloudflare/vitest-plugin` 1.12.1 (current official docs, 2026-12-17) with Vitest 4.1.12.
- **TypeScript 5.9.3** (not 7.0.2): `eslint-config-next@16.5.3` declares `typescript >=4.8.4 <6.1.0`.
- **ESLint 9.39.5** (not 10): conservative compatibility with `eslint-config-next@16.5.3`.
- **One D1 database per environment**: `DB` and `NEXT_TAG_CACHE_D1` bind the same database; the `revalidations` table is part of the Drizzle schema/migration.
- **No Durable Object queue** for caching: OpenNext docs state the queue is only needed for time-based revalidation; this project uses on-demand only. No regional cache yet, so no cache-purge component needed in Phase 0.
- **Prototype caching** uses `unstable_cache` (tag `products`, `revalidate: false`) inside a dynamic page so the data cache works without build-time D1 access; Phase 2/3 will confirm final catalogue page caching strategy under OpenNext.
- **Test data**: `scripts/seed-local.sql` and `tests/helpers.ts` contain only obviously fake `TEST …` rows and fake fees (EGP 50/70), local/test only.

## Deviations

- Full §8 schema/migration was written in Phase 0 (prototype needed products/orders/stock checks); Phase 1 still owns catalogue export, real seed, image pipeline and diff report.
- `/api/checkout` exists now as a Phase 0 prototype of the batch write path; it will be completed in Phase 3 rather than starting from zero.
- Prototype revalidation endpoint `/api/prototype/revalidate` (shared-secret header, fails closed when `REVALIDATE_TOKEN` missing) is temporary; Phase 4A replaces it with authenticated admin revalidation.
- Test DB reset is done explicitly in `seedTestData` because `@cloudflare/vitest-plugin` isolates storage per test file, not per test.
- `next build` warns about a stray `/Users/ahmed/package-lock.json` outside the repo; harmless, not configured away.

## Docs checked 2026-12-17

- OpenNext Cloudflare Get Started and Caching pages: R2 incremental cache + `d1NextTagCache`, `revalidations(tag, revalidatedAt, stale, expire)`, queue only for time-based revalidation, static-assets cache cannot revalidate.
- Next.js `unstable_cache` and `revalidateTag` reference pages: `unstable_cache` still supported in Next 16; `revalidateTag(tag, profile)` two-argument form, `{ expire: 0 }` for immediate blocking revalidation from route handlers.
- Cloudflare Vitest integration docs: `@cloudflare/vitest-plugin` with `cloudflareTest()`, `readD1Migrations`, `applyD1Migrations`, `cloudflare:test`.
- npm registry versions/peer deps for pinned packages.

## TODO(owner)

- Preflight items 1–6 above.
- §16 decisions needed later: bottle size, "Inspired by" for Bonita, logo file (Phase 2); shipping fee per governorate or flat + free-shipping threshold, WELCOME15 terms (Phase 3); admin email addresses (Phase 4A); notification emails + WhatsApp number (Phase 5); returns/exchange/shipping/privacy wording (Phase 6); real stock quantities (cutover).
- Confirm corrected spellings "Bleu de Chanel Exclusive" (live: "Blu de Chanel") and "Invictus" (live: "Invectus").

## Next phase

1. Owner completes preflight 1–2 (Cloudflare login, R2 decision) and 3–5; then finish Phase 0: create staging D1/R2, apply migrations, deploy staging, verify staging loads, measure CPU time for (a)–(c) over ≥ 50 requests from Cloudflare metrics.
2. Only after Phase 0 sign-off: Phase 1 (catalogue export, image pipeline, real seed, diff report).
