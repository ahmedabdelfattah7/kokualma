# PROGRESS.md — KUKO ALMA

Last updated: 2026-12-17

## Current phase

**Phase 1 — Catalogue and database: local work complete (gates pass).** Phase 0 staging deploy + CPU metrics remain blocked on owner preflight (see Blockers). Phase 1 staging seed/upload and Phase 0 staging measurements both wait on the owner's Cloudflare account and R2 decision.

## Done (Phase 1)

- Imported the owner-supplied catalogue export into `data/`: `data/catalogue-export.json` (raw `products.json`, 20 products), `data/catalogue-export.csv`, 40 original images in `data/images/` (SHA-256 verified against the export), provenance script at `scripts/export/export_kukoalma.py`, and `data/README.md`. No customer data; live site was not touched or scraped.
- `src/lib/catalogue.ts`: shared pure catalogue logic — reviewed plan §5 list (names, slugs, categories, prices, sale prices, sold-out state, reviewed "Inspired by" spellings), export normalization (prices → integer piasters, sale price null when absent), season-suitability parsing to `season_json` (`spring`/`summer`/`autumn`/`winter`), intro-description extraction, deterministic ULID generation, 27-governorate list, placeholder stock (0 sold out, 10 otherwise), seed statement/SQL builder, diff-report builder.
- `scripts/catalogue/build.ts` (`pnpm catalogue:build`): verifies all 40 original image hashes, writes `data/catalogue-diff.md` and `data/generated/seed.sql`, fails if the export differs from plan §5. Current run: 20 products (Men 11, Women 6, Unisex 3), 40 images, 27 shipping zones, 3 sold out (`cocaya`, `bonbon`, `luliva`), 0 mismatches.
- `data/catalogue-diff.md`: full per-product comparison vs §5 (all match), table of 14 "Inspired by" differences (live vs reviewed §5, including corrected "Bleu de Chanel Exclusive" / "Invictus"; Bonita missing → `TODO(owner)`), seeded placeholder/TODO list, missing/empty live fields.
- `scripts/images/build.ts` (`pnpm images:build`): developer-machine pipeline using `sharp@0.35.6`; converts the 40 originals to WebP at 400, 800 and 1600 px wide, quality 80 → 120 files in `data/generated/products/<slug>/<slug>-NN-<width>.webp` (6,556,806 bytes total) plus `data/generated/images-manifest.json` (keys, dimensions, bytes, SHA-256). `data/generated/` is git-ignored.
- `scripts/images/upload.ts` (`pnpm images:upload:local`): uploads the 120 generated WebPs to local R2 emulation bucket `kukoalma-images-local` with `image/webp` and immutable cache headers; staging upload intentionally refused until owner preflight is done.
- `wrangler.jsonc` + `src/types/env.d.ts`: added `IMAGES` R2 binding (local `kukoalma-images-local`; staging `kukoalma-images-staging` placeholder name) separate from the OpenNext incremental cache bucket.
- `pnpm db:seed:local`: one command from an empty local database (runs `catalogue:build`, applies migrations, applies the generated seed). Verified on a wiped local D1: 20 products, 3 categories, 40 product images, 27 governorates (all fee NULL), 3 sold out / 17 in stock, counter `order_number = 1000`, setting `store_name = "KUKO ALMA"`; prices, sale prices and stock placeholders match the export with 0 mismatches.
- Tests: 8 files / 64 tests pass (14 new in Phase 1). New `tests/unit/catalogue.test.ts` covers §5 comparison, normalization, reviewed inspired-by values, season parsing, description/notes split, image keys/alt text, 27 governorates, deterministic valid ULIDs, repeatable SQL. New `tests/db/catalogue-seed.test.ts` applies the generated statements to real D1 in workerd and checks all 20 products, 40 images, 27 zones, counter/settings and repeat-run idempotence.
- Removed the Phase 0 fake seed SQL (`scripts/seed-local.sql`); checkout/API tests keep their obviously fake fixture in `tests/helpers.ts` only.
- `src/app/(store)/page.tsx`: hides the "Inspired by" line when empty (Bonita).

### Local seed evidence (2026-12-17)

```
$ rm -rf .wrangler/state/v3/d1 && pnpm db:seed:local
# migrations applied (0000_tired_shard.sql), seed statements succeeded

SELECT counts from local D1:
{
  products: 20, categories: 3, images: 40, zones: 27,
  null_fee_zones: 27, sold_out: 3, in_stock: 17, p750: 12
}
DB rows: 20 price/sale/stock mismatches: 0
sample: { slug: 'baron', price: 75000, sale_price: 55000, stock: 10, inspired_by: 'Marbert Man' }
sample: { slug: 'bonita', price: 75000, sale_price: 65000, stock: 10, inspired_by: '' }
```

### Image pipeline evidence (2026-12-17)

```
$ pnpm images:build
{ "images": 40, "variants": 120, "totalBytes": 6556806,
  "manifest": "data/generated/images-manifest.json",
  "outputDir": "data/generated/products" }
```

```
$ pnpm images:upload:local
uploaded 20/120
uploaded 40/120
...
uploaded 120/120
{
  "bucket": "kukoalma-images-local",
  "uploaded": 120,
  "objects": 120
}

$ wrangler r2 object get kukoalma-images-local/products/baron/baron-01-400.webp --local --file=<tmp>
# SHA-256 of downloaded object == SHA-256 of data/generated/products/baron/baron-01-400.webp
965b3c86bd4c2beedc8d98c21f047b114503c6cbd637cb8100fcc48eed6d4221
```

Local OpenNext preview against the seeded local D1 (2026-12-17): `GET /` renders all 20 catalogue
products (Men/Women/Unisex) with reviewed names, prices in EGP and "Inspired by" lines; Bonita's
empty "Inspired by" line is omitted; `GET /api/health` returns `{"ok":true,"env":"local"}`.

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

 Test Files  8 passed (8)
      Tests  64 passed (64)
   Start at  20:13:32
   Duration  3.65s (transform 2.98s, setup 367ms, import 7.50s, tests 220ms, environment 0ms)

> kukoalma@0.0.0 build /Users/ahmed/kukoalma
> next build

▲ Next.js 16.5.3 (Turbopack)
⚠ Warning: Next.js ignored package-lock.json in /Users/ahmed because it is outside the current Git repository (/Users/ahmed/kukoalma).
 To use this directory, set `turbopack.root` in your Next.js config.

✓ Running next.config.ts took 653ms
Using secrets defined in .dev.vars

  Creating an optimized production build ...
✓ Compiled successfully in 534ms
  Running TypeScript ...
  Finished in 2.8s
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

`pnpm format:check` passes.

## Phase 0 summary (earlier, still valid)

- Scaffold: Next.js 16.5.3 App Router, React 19.3.1, TypeScript 5.9.3 strict, Tailwind v4.3.5 tokens, `next/font` (Fraunces, Manrope, IBM Plex Sans Arabic), ESLint 9, Prettier, Playwright config + smoke spec skeleton, `AGENTS.md`, `PROGRESS.md`, `KUKOALMA_AGENT_PLAN.md`.
- `@opennextjs/cloudflare` 1.21.1: R2 incremental cache + D1 Next tag cache, no Durable Object queue (on-demand revalidation only), `public/_headers`, no `proxy.ts`/middleware.
- Drizzle schema for all §8 tables + `revalidations` (camelCase `revalidatedAt`), migration `drizzle/0000_tired_shard.sql`.
- Hono API at `/api/*`: `GET /api/health`, `POST /api/checkout` (prototype), token-protected `POST /api/prototype/revalidate`.
- Shared libs: money (piasters), phone normalisation, ids/tokens/hash, checkout Zod schemas + duplicate merge, totals.
- Checkout prototype: validation, idempotency before side effects, server totals, `expectedTotal` 409 with quote, single `db.batch()` with CHECK-violation stock guard (`ELSE -1`), counter/order/items writes, unique-key re-read. Turnstile, rate limiting, coupons, `email_logs`, cancel/restore and revalidate-on-zero are Phases 3–5.
- Local OpenNext preview verified: cache fill/hit (same `cachedAt`), checkout 201 + idempotent replay 200, direct DB change hidden until `POST /api/prototype/revalidate` then refreshed cache.

## Fix after Phase 1 review (2026-12-17, branch `fix/concurrent-order-number`)

- Bug (Phase 0 checkout prototype): the order number was read before the batch, so two concurrent orders picked the same `KA-n` and the second failed with `INTERNAL_ERROR` 500.
- Fix: the counter is incremented and the order number built inside the same `db.batch()` (plan §9).
- Test added in `tests/db/checkout.test.ts` (failed before the fix). Lint, typecheck, test (65/65), build and `format:check` pass.

## Blockers (owner preflight — §4, not confirmed)

1. **Cloudflare account + login**: run `pnpm wrangler login` on this build machine (owner action). Needed for staging D1/R2 creation, deploy to `workers.dev`, staging seed/upload and the 50+ request CPU metrics.
2. **R2 activation decision** (§3.4): R2 may require a payment method; owner decides. Without it, staging incremental cache, images bucket and upload cannot work.
3. **Private Git repository** (or confirm local Git only). A local repo exists on `main`; no remote configured and nothing pushed.
4. **Where kukoalma.com DNS and mailboxes are hosted today** (needed for Phase 7 cutover planning).
5. **Admin auth choice** (§3.2/§16): accept Cloudflare Access (recommended) or approve Workers Paid $5/month for password login.
6. Later: Resend account (Phase 5), Zero Trust setup (Phase 4A).

## Not done / not verified

- **Phase 0 staging deploy + CPU time measurements**: still not done (blocked by preflight 1–2). No staging URL, no ≥50-request Cloudflare metrics for (a)–(c).
- **Phase 1 staging seed / R2 upload**: not run (blocked by preflight 1–2; staging D1 ID and bucket names are placeholders). Local seed and local image pipeline were verified.
- **Image serving on the storefront**: Phase 2 (loader/route reading the `IMAGES` binding, srcset, 4:5 cards, hover cross-fade). Phase 1 produced variants + manifest only.
- **Staging fake shipping fees**: not seeded yet; all 27 governorates have `fee = NULL` in the Phase 1 seed, so checkout refuses every governorate until fees are set (staging fake fees planned in Phase 3 / staging seed).
- `pnpm test:e2e`: not run (Playwright browsers not installed; gate starts Phase 3). Smoke spec exists.
- Checkout prototype still excludes Turnstile, rate limiting, coupons, `email_logs` rows, cancel/restore and revalidate-on-zero (Phases 3–5).
- `[verify]` plan items (D1/R2/Resend free-tier numbers, Access free-plan limits, `r2.dev` production suitability, Workers rate-limit binding, Resend test sender/idempotency keys) still unverified.
- Full CSP (incl. frame-ancestors) deferred to Phase 7; Lighthouse/screenshots are Phase 2.
- No fresh live-site export was performed; the owner-provided package (2026-12-17T17:38:40Z) was used.

## Decisions

- **Node 24 required**: Homebrew Node 23.4.0 broke Wrangler's `undici@8.13.1`; installed `node@24` (24.24.0) via Homebrew and linked it. pnpm 10.20.0 installed globally (corepack shim was broken).
- **Vitest plugin**: `@cloudflare/vitest-plugin` 1.12.1 (old pool-workers package deprecated) with Vitest 4.1.12.
- **TypeScript 5.9.3 / ESLint 9.39.5**: compatible with `eslint-config-next@16.5.3`.
- **One D1 per environment**: `DB` and `NEXT_TAG_CACHE_D1` share the database; `revalidations` table in Drizzle schema/migration.
- **No DO queue** for caching: OpenNext docs say queue is only for time-based revalidation; this project uses on-demand only.
- **Phase 1 seed source**: raw export kept untouched in `data/catalogue-export.json`; seeded `inspired_by` uses reviewed plan §5 spellings. Bonita has no live value → stored as empty string (schema NOT NULL) and UI hides it; `TODO(owner)`.
- **Description split**: `products.description` = intro paragraph only (whitespace collapsed); notes in `notes_top`/`notes_heart`/`notes_base`; season percentages in `season_json`; raw full text remains in the export JSON. `short_description` is not stored (no schema column).
- **Placeholder stock**: 0 sold out, 10 otherwise, per plan Phase 1; flagged `TODO(owner)`. `is_featured = false` for all (`TODO(owner)`), `size_ml = NULL` for all (`TODO(owner)`).
- **Governorates**: 27 English names, seeded alphabetically with `fee = NULL`, `is_active = 1` (plan §8); only `store_name = "KUKO ALMA"` seeded in `settings`.
- **Images**: all originals converted to WebP at 400/800/1600 px wide, quality 80 (smaller originals upscaled to satisfy the fixed srcset widths); alt text generated as `"<name> extrait de parfum"` per §6 (export alt was empty); DB stores original dimensions and `r2_key_base = products/<slug>/<slug>-NN`. `sharp@0.35.6` is a devDependency used only on the developer machine.
- **Generated artefacts**: `data/generated/` git-ignored (seed SQL, WebP variants, manifest); `data/catalogue-diff.md` committed. Node 24 runs the `.ts` scripts natively; `allowImportingTsExtensions` enabled so scripts and app/tests share `src/lib/catalogue.ts`.
- **Local image upload is sequential**: Wrangler's local R2 state is SQLite-backed; parallel wrangler processes failed with `SQLITE_BUSY`, so `scripts/images/upload.ts` uploads one object at a time.
- **Seed idempotence**: `pnpm db:seed:local` applies migrations (idempotent) then runs the generated seed, which deletes and re-inserts catalogue/order tables; local/staging only, never production.
- **Deterministic ULIDs**: category/product/image/zone IDs are derived from fixed namespace keys and the export timestamp so re-running the seed produces identical IDs.

## Deviations

- **Phase 1 local work executed while Phase 0 staging deploy/CPU metrics are still blocked**: the owner supplied the catalogue export package after Phase 0's local report; Phase 1 local acceptance does not need Cloudflare. Phase 0 staging remains unfinished and unapproved.
- Full §8 schema/migration was written in Phase 0 (prototype needed products/orders/stock checks); Phase 1 used it as-is with no new migration.
- `/api/checkout` and `/api/prototype/revalidate` remain Phase 0 prototypes to be completed/replaced in Phases 3/4A.
- `pnpm db:seed:local` runs migrations before seeding so a truly empty local database can be seeded with one command (the plan acceptance says "from an empty database, one command").
- Phase 0 fake `scripts/seed-local.sql` was removed; obviously fake checkout/API test fixtures live only in `tests/helpers.ts`.
- Staging fake fees are not part of the Phase 1 seed yet (all fees NULL per §8); staging seeding is blocked anyway.
- Test DB reset is explicit in `seedTestData` because `@cloudflare/vitest-plugin` isolates storage per test file, not per test.
- `next build` warns about a stray `/Users/ahmed/package-lock.json` outside the repo; harmless, not configured away.

## Docs checked 2026-12-17

- OpenNext Cloudflare Get Started and Caching pages: R2 incremental cache + `d1NextTagCache`, `revalidations(tag, revalidatedAt, stale, expire)`, queue only for time-based revalidation, static-assets cache cannot revalidate.
- Next.js `unstable_cache` and `revalidateTag` reference pages: `unstable_cache` supported in Next 16; `revalidateTag(tag, profile)` two-argument form, `{ expire: 0 }` for immediate revalidation from route handlers.
- Cloudflare Vitest integration docs: `@cloudflare/vitest-plugin` with `cloudflareTest()`, `readD1Migrations`, `applyD1Migrations`, `cloudflare:test`.
- npm registry: pinned versions and peer deps; `sharp@0.35.6` (dev machine image processing, Node >=20.9).
- Node 24 native TypeScript execution probed locally for the build scripts (erasable TS + explicit `.ts` relative imports).

## TODO(owner)

- Preflight items 1–6 above (Cloudflare account/login, R2 activation, private repo, DNS/mail host, admin auth choice, later Resend/Zero Trust).
- **Real stock quantities** for all 20 products (seed currently uses placeholder 0 sold out / 10 in stock).
- **Bottle size (ml)** for all products (currently NULL).
- **"Inspired by" for Bonita** (missing on live site; currently empty).
- Confirm the reviewed §5 "Inspired by" spellings used in the seed vs live text: corrected "Bleu de Chanel Exclusive" (live "Blu De chanel Exclusive") and "Invictus" (live "Invectus"), plus capitalization/spelling normalisations for Bond, Cocaya, Glamour, Limora, Omerta, Toxic, Wahg, Flirty, Lush Blush, Champagne, Rozella.
- Which products are **featured** (`is_featured` is false for all).
- **Shipping fee per governorate or flat + free-shipping threshold**, and **WELCOME15** terms (Phase 3 launch blockers; fees currently NULL).
- Admin email addresses (Phase 4A); notification emails, WhatsApp number, announcement text (Phase 5 / settings).
- Returns, exchange, shipping and privacy wording (Phase 6); real stock quantities (cutover); logo file (Phase 2).

## Next phase

1. Owner completes preflight 1–2 (Cloudflare login, R2 decision) and 3–5; then finish Phase 0 staging deploy + CPU measurements (≥50 requests) and seed/upload staging for Phase 1.
2. On owner sign-off of Phase 1: Phase 2 (storefront design: header/footer/home/shop/category/product/cards/animation/SEO, image loader serving WebP variants from the `IMAGES` R2 binding, Lighthouse targets, screenshots for approval).
