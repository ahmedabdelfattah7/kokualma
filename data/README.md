# Catalogue data

Source: owner-supplied package exported from the public kukoalma.com store on
2026-12-17T17:38:40Z UTC (read-only, no login, no customer data). The raw files are kept
untouched as the reviewable record; nothing in this folder is edited by hand.

## Contents

- `catalogue-export.json` — original `products.json` from the export package: metadata plus
  20 products with prices (EGP), categories, descriptions, notes, season suitability and
  image metadata (source URL, dimensions, SHA-256, gallery order).
- `catalogue-export.csv` — human-review copy of the same core fields.
- `images/` — 40 original full-size product images (2 per product, original format).
- `catalogue-diff.md` — generated report comparing the export with plan §5 and listing the
  seeded values, spelling corrections and `TODO(owner)` fields. Regenerate with
  `pnpm catalogue:build`.
- `generated/` — git-ignored build output (`seed.sql`, WebP variants, image manifest),
  produced by `pnpm catalogue:build` / `pnpm images:build`.

The export script used by the owner is kept at `scripts/export/export_kukoalma.py` for
provenance; the agent does not run it (it reads the live public site, which is out of scope
unless the owner asks for a fresh export).

## How the seed uses it

- Categories: Men (`men`), Women (`women`), Unisex (`unisex`).
- Prices are converted to integer piasters (`EGP × 100`); `sale_price` is null when the
  product is not on sale.
- Slugs match the live site so `/product/<slug>` stays stable.
- `inspired_by` uses the reviewed plan §5 spelling (raw live values remain in the JSON);
  Bonita has no live value, so it is seeded empty and listed as `TODO(owner)`.
- `description` holds the intro paragraph; `notes_top` / `notes_heart` / `notes_base` hold
  the note lists; `season_json` holds `{ spring, summer, autumn, winter }` percentages.
- Placeholder stock per plan Phase 1: 0 for sold out (Cocaya, BonBon, Luliva), 10 otherwise
  — `TODO(owner)`: real quantities. `size_ml` is NULL for all products (`TODO(owner)`).
- All 27 Egyptian governorates are seeded in `shipping_zones` with `fee = NULL`
  (`TODO(owner)`). Only `store_name` is seeded in `settings`; other settings are
  `TODO(owner)`.
- Images: `product_images.r2_key_base = products/<slug>/<slug>-NN`; the image pipeline
  emits WebP variants at 400, 800 and 1600 px wide (`<base>-<width>.webp`, quality 80) and
  seeds alt text `"<name> extrait de parfum"`.

## Commands

```sh
pnpm catalogue:build        # writes data/catalogue-diff.md + data/generated/seed.sql
pnpm db:seed:local          # build + migrate + seed local D1 (local only; never production)
pnpm images:build           # writes WebP variants + data/generated/images-manifest.json
pnpm images:upload:local    # uploads variants to local R2 emulation (bucket kukoalma-images-local)
```
