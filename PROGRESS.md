# PROGRESS.md — KUKO ALMA

Last updated: 2026-12-17

## 2026-12-19: Arabic and English (branch `localization`)

- Shop in English at the usual addresses and Arabic under `/ar` (right to left), with a two-part language switch in the header. Static pages for both; `/en/...` redirects to the plain address.
- Database: `name_ar` (categories, products), `inspired_by_ar`, `description_ar`, `notes_*_ar`, `governorate_ar`. Migration `0002` adds them; `0003` fills empty ones for existing databases. The seed includes them.
- Dashboard: English and Arabic fields for products and categories; Arabic names shown when the dashboard is in Arabic.
- Fonts for Arabic: El Messiri (headings), Tajawal (text).
- Not translated: order and contact emails; the "Inspired by" brand names; image files and videos; the store name.
- Deployed to staging 2026-12-19 (migrations 0002 to 0005 applied there, database backed up first).
- Risk to check before production: the build appears to prerender shop pages from the developer machine's database and cached data (`.next/cache`), not the target environment's. Change the cache key, or clear that cache, after catalogue changes made by migration.
- TODO(owner): review all Arabic wording, especially product descriptions and the policy pages.

## Current phase

**Phase 2 — Storefront design: in progress, NOT complete, work stopped (2026-12-17).** The owner paused this session's front-end work and handed the front end to another Claude session. Only the first slice was built locally: one product card, the `/product/[slug]` page, page-level caching and the image serving route. No owner screenshot approval, no staging deploy, no Lighthouse run. Phase 0 staging deploy + CPU metrics and Phase 1 staging seed/upload remain blocked on owner preflight (see Blockers).

**Ownership boundary (owner instruction, 2026-12-17):** this session does not touch `src/app/(store)`, `src/components`, `src/app/globals.css`, fonts or animations. When asked, this session works only on database, API, checkout logic, admin and email, on a separate branch or worktree, and does not style storefront pages.

## Phase 2 status (branch `phase-2-storefront-design`, unmerged, local only)

### Finished

- **Image pipeline without upscaling**: `scripts/images/build.ts` now uses `variantWidthsFor()` from `src/lib/images.ts`; standard widths 400 and 800 only when strictly narrower than the original, plus the original's real width as the largest variant. Regenerated `data/generated/images-manifest.json` + WebPs: 40 originals → 117 variants (5,322,874 bytes), no 1600 px upscales. Uploaded 117 variants to local R2 bucket `kukoalma-images-local`; deleted the 40 stale `-1600.webp` objects from local R2.
- **Image serving route**: `src/app/images/[...key]/route.ts` (`dynamic = "force-dynamic"`) reads the `IMAGES` R2 binding via `getEnv()` and calls `serveImage()` in `src/server/images.ts`. Returns WebP with `Content-Type: image/webp`, `Cache-Control: public, max-age=31536000, immutable`, `ETag`, `X-Content-Type-Options: nosniff`; invalid/missing keys return 404 `no-store`. Local preview verified: `GET /images/products/baron/baron-01-826.webp` → 200 WebP 826x1033; `-1600.webp` and `-999.webp` → 404.
- **Page-level caching (not only data)**: removed `export const dynamic = "force-dynamic"` from the prototype home page; `/` and `/product/[slug]` now export `revalidate = false` and are prerendered/SSG (build shows `○ /` and 20 `● /product/*` pages). `generateStaticParams()` lists active slugs. `getCachedCatalogue()` (`unstable_cache`, key `storefront-catalogue-v2`, tag `products`, `revalidate: false`) feeds both pages.
- **Caching verified locally in OpenNext preview**: repeated `GET /` and `GET /product/baron` returned `x-nextjs-cache: HIT` with `Cache-Control: s-maxage=31536000`; `POST /api/prototype/revalidate` with the local token (`revalidateTag("products", { expire: 0 })`) made the next `/` and `/product/baron` requests `MISS` then `HIT`; the home page's `Cached at` timestamp changed from `2026-12-17T18:29:18.338Z` to `2026-12-17T18:33:04.736Z`. OpenNext preview populated 25 build cache entries into local R2 + D1 tag cache.
- **Design foundation (partial)**: existing tokens in `src/app/globals.css`; added product-card hover CSS (second image cross-fades, primary scales to 1.03, `@media (hover: hover)` only, disabled under `prefers-reduced-motion`); root layout `metadataBase` + default Open Graph locale/site name; store layout with slim ivory header (centred "KUKO ALMA" wordmark, Men/Women/Unisex/Shop All nav, cart count 0) and deep espresso footer.
- **ProductCard** (`src/components/store/product-card.tsx`): 4:5 image, serif name, muted "Inspired by" (hidden when empty), effective price with struck old price, gold-outline Sale badge, taupe Sold out badge, second image cross-fade on hover-capable devices, always-visible Add to cart button disabled until cart exists (shows "Sold out" when stock ≤ 0).
- **Product page** (`src/app/(store)/product/[slug]/page.tsx`): breadcrumb, gallery (`ProductGallery` client component with thumbnails), category + "Extrait de Parfum", name, inspired-by (hidden when empty), price/sale badge, stock state, bottle size (hidden while NULL), disabled quantity stepper + Add to cart + Buy now (`PurchasePanel`, "Online ordering opens soon" / sold-out copy), description, fragrance notes, season suitability bars (`SeasonBars`), related products (up to 4 from same category as `ProductCard`s), Product JSON-LD (`buildProductJsonLd`), canonical + Open Graph + Twitter metadata, 404 for unknown/inactive slug. Empty sections are hidden.
- **Tests**: 12 files / 80 tests pass (16 new). New `tests/unit/images.test.ts`, `tests/unit/storefront.test.ts`, `tests/unit/product-jsonld.test.ts`, `tests/db/storefront.test.ts` (D1 catalogue query with seeded 20 products/40 images, no 1600 widths; image route headers/404s). Updated `tests/helpers` untouched; existing 64 tests still pass.
- **Gates (2026-12-17, real output)**: `pnpm lint` (no errors/warnings), `pnpm typecheck`, `pnpm test` (12 files, 80 tests passed), `pnpm build` (23 static pages, `/` static, `/product/[slug]` SSG with 20 paths, `/api/*` and `/images/[...key]` dynamic), `pnpm format:check` all pass.
- **Local screenshots captured (not delivered/approved)**: desktop 1280 and mobile 390 full-page screenshots of `/product/baron` were generated during preview in the session temp dir; the last mobile header alignment fix (`col-start-*` on the header grid) was made after those captures and gates pass, but was not re-captured before work stopped.

### Unfinished

- **Owner approval**: screenshots were not presented for approval; Phase 2 is not complete.
- **Other storefront pages**: home redesign (still the Phase 0 prototype list, now cached and wrapped in the new header/footer), `/shop`, `/shop/[category]`, `/cart` + drawer, `/about`, `/contact`, `/shipping`, `/returns`, `/privacy`, `/terms`, branded 404, newsletter capture, search/filter/sort, full animations (hero fade/drift, parallax, scroll reveals, cart drawer), sitemap/robots/OG images, favicon.
- **Cart/checkout UI**: cart count is hard-coded 0; Add to cart / Buy now / quantity controls are visibly disabled until Phase 3.
- **Footer**: Instagram (`kuko_alma`) and TikTok (`kuko.alma`) links only; Facebook link from the live site is missing (plan §6), policies/contact links point to pages not built yet.
- **Owner inputs not supplied** (message contained unfilled template placeholders): logo file (using typographic wordmark fallback), featured products (`is_featured` false for all), Bonita "Inspired by" (empty, hidden), bottle size (NULL, hidden), design references.
- **Staging**: not deployed/built for staging; staging R2 image upload and cache verification not run; Lighthouse targets not measured; `pnpm test:e2e` not run (Playwright browsers not installed; gate starts Phase 3; screenshots used local Chrome channel).
- **Staging URL/canonical**: `NEXT_PUBLIC_SITE_URL` is unset, so canonical/OG/JSON-LD default to `https://kukoalma.com`; set for staging before deploy.
- **Build-time prerender caveat**: catalogue pages are prerendered at build time from whatever D1 the build reads (local seeded D1 today); OpenNext preview/deploy populates the R2 cache from those build entries. For staging, build against matching seed or trigger on-demand revalidation after deploy (verify at staging deploy).

### Broken / known interim issues

- Header nav, footer links, product breadcrumb category link and "View all" point to routes not built yet (`/shop`, `/shop/men`, `/shop/women`, `/shop/unisex`, `/cart`, `/contact`, `/shipping`, `/returns`, `/privacy`, `/terms`) and return **404**; Next `<Link>` prefetch of those links also logs 404 console errors on the product page.
- `/favicon.ico` returns **404** (no icon file yet).
- No functional failures in lint, typecheck, tests, build, image serving or cache revalidation. Old `-1600.webp` keys no longer exist locally (deleted) and are not referenced by the app.

### Data and image functions used by the pages

- `src/db/index.ts`: `getDb()` (request-scoped Drizzle over `DB`), `getEnv()` (Cloudflare bindings).
- `src/db/queries/storefront.ts`: `loadCatalogueFromDb(db)` — reads active products joined to active categories + `product_images` in two D1 queries, orders products by `sortOrder`/`name`, images primary-first, parses `season_json`; types `StoreProduct`, `StoreProductImage`.
- `src/server/storefront.ts`: `getCachedCatalogue()` (`unstable_cache`, tag `products`, no time-based revalidation), `getCatalogue()` (React `cache` request dedupe), `relatedProducts(products, product, limit = 4)`, `CATALOGUE_CACHE_TAG = "products"`.
- `src/lib/storefront.ts`: `parseSeasonJson()`, `effectivePrice()`, `isSoldOut()`, `sortProductImages()`, `metaDescription()`, `SEASONS`, `SeasonSuitability`.
- `src/lib/images.ts`: `variantWidthsFor(originalWidth)`, `imageObjectKey(r2KeyBase, width)`, `imageUrl(r2KeyBase, width)`, `fallbackImageWidth(originalWidth)`, `imageSrcSet(r2KeyBase, originalWidth)`, `isImageObjectKey(key)`, `STANDARD_IMAGE_WIDTHS = [400, 800]`, `IMAGE_ROUTE_PREFIX = "/images/"`.
- `src/server/images.ts`: `serveImage(bucket, key)`, `IMAGE_CACHE_CONTROL`; called by `src/app/images/[...key]/route.ts` with `getEnv().IMAGES`.
- `src/lib/product-jsonld.ts`: `buildProductJsonLd(input)` (Product + Offer, EGP, effective price, InStock/SoldOut, `<` escaped).
- `src/lib/site.ts`: `getSiteUrl()` (reads `NEXT_PUBLIC_SITE_URL`, defaults to `https://kukoalma.com`).
- `src/lib/money.ts`: `formatEGP()` (existing display edge).
- Components: `src/components/store/product-card.tsx`, `product-gallery.tsx` (client), `purchase-panel.tsx`, `season-bars.tsx`, `site-header.tsx`, `site-footer.tsx`; layouts `src/app/(store)/layout.tsx`, `src/app/layout.tsx`.

## Done (Phase 1)

- Imported the owner-supplied catalogue export into `data/`: `data/catalogue-export.json` (raw `products.json`, 20 products), `data/catalogue-export.csv`, 40 original images in `data/images/` (SHA-256 verified against the export), provenance script at `scripts/export/export_kukoalma.py`, and `data/README.md`. No customer data; live site was not touched or scraped.
- `src/lib/catalogue.ts`: shared pure catalogue logic — reviewed plan §5 list (names, slugs, categories, prices, sale prices, sold-out state, reviewed "Inspired by" spellings), export normalization (prices → integer piasters, sale price null when absent), season-suitability parsing to `season_json` (`spring`/`summer`/`autumn`/`winter`), intro-description extraction, deterministic ULID generation, 27-governorate list, placeholder stock (0 sold out, 10 otherwise), seed statement/SQL builder, diff-report builder.
- `scripts/catalogue/build.ts` (`pnpm catalogue:build`): verifies all 40 original image hashes, writes `data/catalogue-diff.md` and `data/generated/seed.sql`, fails if the export differs from plan §5. Current run: 20 products (Men 11, Women 6, Unisex 3), 40 images, 27 shipping zones, 3 sold out (`cocaya`, `bonbon`, `luliva`), 0 mismatches.
- `data/catalogue-diff.md`: full per-product comparison vs §5 (all match), table of 14 "Inspired by" differences (live vs reviewed §5, including corrected "Bleu de Chanel Exclusive" / "Invictus"; Bonita missing → `TODO(owner)`), seeded placeholder/TODO list, missing/empty live fields.
- `scripts/images/build.ts` (`pnpm images:build`): developer-machine pipeline using `sharp@0.35.6`; converts the 40 originals to WebP at 400/800 px and the original's real width (no upscaling; Phase 2 update) at quality 80 → 117 files in `data/generated/products/<slug>/<slug>-NN-<width>.webp` (5,322,874 bytes total) plus `data/generated/images-manifest.json` (keys, dimensions, bytes, SHA-256). `data/generated/` is git-ignored.
- `scripts/images/upload.ts` (`pnpm images:upload:local`): uploads the 117 generated WebPs to local R2 emulation bucket `kukoalma-images-local` with `image/webp` and immutable cache headers; staging upload intentionally refused until owner preflight is done.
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
- **Image serving on the storefront**: local route + components done in Phase 2 (see Phase 2 status); staging serving/caching not verified.
- **Phase 2 storefront design**: in progress only (product card + product page + caching + image route); other pages, Lighthouse and owner approval remain unfinished (see Phase 2 status).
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
- **Images**: all originals converted to WebP at 400/800 px and the original's real width (never upscaled; Phase 2 change), quality 80; alt text generated as `"<name> extrait de parfum"` per §6 (export alt was empty); DB stores original dimensions and `r2_key_base = products/<slug>/<slug>-NN`. `src/lib/images.ts` is the single source of variant widths; `sharp@0.35.6` is a devDependency used only on the developer machine.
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

1. Owner preflight 1–5 still open; Phase 0 staging deploy + CPU measurements and Phase 1 staging seed/upload remain blocked.
2. Front end (Phase 2) was handed to another Claude session by the owner on 2026-12-17; this session stopped storefront work. When the owner asks again, this session works only on database/API/checkout/admin/email on a separate branch or worktree.

## Home page design (2026-12-17, this session owns the storefront design)

- Owner decisions: mix of dark and ivory (replaces the light-only direction of plan §6); home follows the current kukoalma.com layout; owner supplied the logo.
- Done: transparent logo (`public/brand/logo.png`) in header/footer and `src/app/icon.png`; home with Men/Unisex/Women photo panels, Signature Deals banner and 4 featured products (BonBon, Primal, Sky, Vim until admin flags exist); `/shop` and `/shop/[category]`. Lint, typecheck, test (80/80), build and format:check pass; 360 px header checked.
- `public/home/*.webp`: owner-supplied ChatGPT images (men, unisex, women, Primal bottle), 600 and 1024 px. They replace the earlier photos, including the one with another brand's bottle.
- "Limited time" deals copy is taken from the current site. TODO(owner): confirm, and WhatsApp number for the floating button.
- Not done: filter/sort/search, cart, static pages, Lighthouse, e2e.
- Category pages have silent looping video heroes (`public/video/`, original quality with audio removed; men and unisex are 720p, women 1080p, poster, pause button, no autoplay with reduced motion), from owner-supplied files. TODO(owner): confirm the footage is licensed for commercial web use.

## Phase 3: cart and checkout (2026-12-17, branch `phase-3-cart-checkout`, local only)

- Done: cart (localStorage holds IDs and quantities only), `/cart`, `/checkout`, `/order/[token]`, `POST /api/cart/validate`, coupons inside the order batch, Turnstile verification (skipped only when APP_ENV is local/test; staging/production refuse orders without keys), rate-limit binding, catalogue revalidation when stock reaches 0.
- Owner decision: no online payment. Cash on delivery, Vodafone Cash and InstaPay (manual transfer; owner confirms the order after checking the money). New column `orders.payment_method` (migration 0001). A transfer method is offered only when its setting exists: `payment_vodafone_cash_number`, `payment_instapay_address`.
- Fake local data only: `pnpm db:fake-checkout:local` (fees, test transfer values, coupon TESTONLY10).
- Checks: lint, typecheck, test (97/97), build, format:check pass; one order placed in the local browser.
- Not done: `pnpm test:e2e` (Playwright browsers not installed), staging run and CPU measurement, cart drawer, email after order (hook in the email module at merge), Turnstile widget never exercised with keys, rate-limit binding availability on the free plan unverified.
- TODO(owner): Vodafone Cash number, InstaPay address, shipping fee per governorate, real stock, coupon terms (WELCOME15), Turnstile keys.
- Note for admin work: show `payment_method` on orders and let settings edit the two transfer values.

## Remaining phases taken over by the storefront session (2026-12-17)

- The backend agent reached its usage limit after email; everything else was done here: SEO files, old-URL redirects, information pages, contact and newsletter, shop search/sort, Cloudflare Access verification, admin dashboard (English/Arabic, charts), backup script and HANDOVER.md.
- Deviations: admin pages answer strangers with 404 (API answers 403); no drag-to-reorder for images (buttons); images resized in the browser (JPEG where the browser cannot write WebP); announcement bar and branded OG image not built.
- Local backup and restore rehearsed. Staging backup, deploy, CPU time, real email, Turnstile keys, Access, e2e and Lighthouse are NOT verified.
- Admin emails are in `.dev.vars` (ADMIN_EMAILS), not in git. Owner decision: sign-in by emailed one-time code (Cloudflare Access), no passwords.

## 2026-12-17: KV instead of R2 (owner decision)

- The owner has no payment card for R2. Images and the OpenNext incremental cache now use Workers KV; the tag cache stays in D1.
- Free-plan limits to watch: 100,000 reads and 1,000 writes a day; changes can take about a minute to appear. A traffic spike could stop images loading until the daily reset. R2 remains the option once a card exists.
- `product_images.r2_key_base` keeps its name (no migration); it is the KV key prefix.

## 2026-12-17: staging deployed

- https://kukoalma-staging.kukoalma.workers.dev (noindex). D1 + KV, test data, Turnstile TEST keys, no email, admin closed (no Access yet).
- Checked: main pages 200, photos from KV, old-link 308, robots disallow, admin 404 / admin API 403, one fake order KA-1001 (repeat returns the same order; stock 10 -> 9).
- Worker 1340 KiB gzip. **CPU time 6-118 ms per request (checkout page 104-118 ms, quote API 66 ms), above the free plan's 10 ms limit.** Requests succeeded in testing but may fail under traffic. Needs Workers Paid or optimisation before launch.
- Not tested: order through the browser form, phone layout on staging, real email, e2e, Lighthouse, backup of staging.

## 2026-12-17: CPU optimisation and phone pass

- Cache interception on, checkout page static with `/api/checkout/options`. Staging CPU medians: pages 4-7 ms (was 6-118). Order API calls remain 11-110 ms, above the free 10 ms limit.
- Prerendered pages are built from the local database: after every deploy, call `POST /api/prototype/revalidate` with `REVALIDATE_TOKEN`, or visitors see local prices and stock.
- Touch devices: press animations, 16px form fields. Checked in emulated 375px only, not on a real phone.

## 2026-12-19: UI/UX upgrade, Phase 1 (mobile buying path), local only, not deployed

- Done: sticky product bar (appears 250ms after the main buttons scroll out, hides at the footer), "✓ Added" button fade (300ms), cart badge pop, bottom-sheet cart preview (350ms, Checkout / Continue shopping), phone bottom navigation (Home, Shop, Search, Cart + badge, WhatsApp), sticky checkout bar with total and order total at the top of the form on phones, hidden while the keyboard is open (`.dock` bars via `data-keyboard`), −/+ steppers replacing the cart dropdown, 44px tap targets, safe-area insets (`viewport-fit=cover`).
- Over-stock fix: the quote now returns `maxQty` per line; the cart is lowered (never raised) to stock with a visible message, and add-to-cart/steppers stop at stock. Subtotal is never shown as 0 while lines settle; Checkout stays visible (disabled with a reason only for sold-out/removed items).
- New setting `whatsapp_number` (Settings page, `GET /api/store-info`, cached 5 minutes). The WhatsApp item stays hidden until it is set. TODO(owner): the store WhatsApp number.
- Stock numbers now reach the browser as `maxQty` props (the page already exposed stock through JSON-LD availability only as in/out).
- Not verified: real phones (checked in emulated 390 and 360 px in Chrome only), keyboard hiding on real iOS/Android, `pnpm test:e2e` (Playwright browsers not installed), Lighthouse, Worker CPU of the new `/api/store-info` call (one small D1 read per visit, browser-cached 5 minutes). `pnpm format:check` fails only on untracked `.agents/` and `.claude/` skill files, not on project files.

## 2026-12-19: UI/UX Phase 2 (Safari check, audit fixes, light motion), local only

- iOS Simulator (iPhone 17 Pro, Safari): Phase 1 checked. Bars clear the home indicator, sheet opens, sticky buy bar sits above the nav, checkout bar hides when the keyboard is up. Not a physical phone.
- Audit fixes: sheet `overscroll-behavior: contain`, `scroll-padding-bottom` so bars never cover keyboard focus, `name`/autocomplete on coupon and search fields, `translate="no"` on the brand, balanced heading wrap, `theme-color`, breadcrumb tap-target spacing.
- Motion: first six shop cards rise in (opacity/translate, staggered 70ms); product description, notes and season sections reveal on scroll (existing CSS `reveal`, no JS, reduced-motion safe).
- Not done: visual redesign of home/shop (the existing look was kept), performance profiling on a mid-range Android, e2e.

## 2026-12-19: UI/UX Phase 3 (mobile video rule, regression fix, remaining pages), local only

- Hard rule fixed: category pages no longer autoplay (or even download) their 6-10 MB hero videos on phones. Phones show the poster with a Play button; the video is fetched only on tap. Desktop still autoplays unless reduced motion or data saver. Checked: no `.mp4` request at 390 px; poster verified in iOS Safari.
- Regression fixed: the safe-area padding added to the header and footer containers in the review fixes replaced their side padding, making `/shop/*` pages 8 px too wide. Restored with `max(normal padding, safe-area)`.
- Checked about, questions, contact, shipping, returns, privacy at 390 px (no overflow); home, shop, categories, product, cart, checkout at 360 px (no overflow). Raised standalone links and the contact and video buttons to 44 px (inline links in paragraphs left as they are).
- Not done: Lighthouse and Android profiling, order confirmation page at 390 px, home page redesign (kept the existing look).

## 2026-12-19: brand colour trial, footer, staging deploy

- Brand colour `#320107` (`--color-brand`, hover `#4d0a13`) replaces some blacks on the storefront. Owner is still trying it: its own commit, `81eb3de`, so `git revert 81eb3de` undoes it (the footer keeps `bg-brand`; change that class too).
- Footer: centred brand block with Instagram and TikTok icons, Explore/Help side by side on phones. WhatsApp label tracking tightened so it fits at 320px.
- Staging only: `whatsapp_number` set to the value in the owner's local settings. TODO(owner): confirm it.
- Gates: lint, typecheck, 144 tests, build pass. `pnpm test:e2e` not run (Playwright browsers not installed).
- Staging deploy not followed by revalidation (staging token not on this machine); local and staging prices matched, stock differed by 1 on two products.
- Branch `backend` (API hardening, `8765296`) is not merged here and not in this deploy.

## 2026-12-19: home deals photo

- Primal photo (`public/home/bottle-*.webp`, removed) replaced with the owner-supplied Rozela photo; the card links to `/product/rozella`. Deployed to staging. Lint, typecheck, 144 tests and build pass; e2e not run.
- Deals card fades from the brand colour into the red of the Rozella photo (`--color-rozella`), deployed to staging.
- Home title band now uses the near-black of the photos, which fade up into it (replaces the wine band). Deployed to staging.
- Brand colour brightened to `#7d0b1b` (hover `#9b1024`), taken from the red in the Rozella photo, replacing `#320107` at the owner's request. Small text on it raised to 75% ivory for contrast. Deployed to staging.

## 2026-12-19: production preparation (branch `production-prep`, not deployed, not pushed)

- Merged `backend` (API hardening). Fixed a bug it carried: its 64 KiB body limit also covered `/api/admin/*` and rejected photo uploads. Admin now has a 5 MiB limit (test added). The `backend` branch itself still has the bug.
- `env.production` added to `wrangler.jsonc` with placeholder ids. No Cloudflare resource created.
- `pnpm db:seed:production` (refuses unless empty; inserts only; stock 0) and `pnpm images:upload:production`; both need `--confirm kukoalma-production` and real ids.
- Verified locally: tests, lint, typecheck, OpenNext build, `wrangler deploy --env production --dry-run`, seed rehearsal (second run refused). Nothing run against remote D1/KV; e2e not run.
- Commands for launch day: HANDOVER.md, "Production commands". Launch and domain cutover need the owner's separate written approval.
