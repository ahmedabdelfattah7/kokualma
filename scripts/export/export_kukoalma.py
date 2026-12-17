#!/usr/bin/env python3
"""Read-only export of the public kukoalma.com WooCommerce catalogue.

Sources (public, no login):
- WooCommerce Store API via ?rest_route=/wc/store/v1/products
- Category pages for the custom "Inspired By ..." line (not exposed by the API)

Outputs products.json, products.csv, README.md and images/<slug>-NN.<ext>
next to this script, plus ../kukoalma-data.zip.
"""
import csv
import hashlib
import html
import io
import json
import re
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

import requests
from PIL import Image

BASE = "https://kukoalma.com"
OUT = Path(__file__).resolve().parent
IMG_DIR = OUT / "images"
CATEGORY_PAGES = {
    "Men": "men-fragrances",
    "Women": "women-fragrances",
    "Unisex": "unisex-fragrances-2",
}
CATEGORY_ORDER = {"Men": 0, "Women": 1, "Unisex": 2}

# Expected catalogue verified 2026-12-17 (plan §3), for diff reporting only.
EXPECTED = {
    "baron": ("Men", 750, 550, True), "bond": ("Men", 800, 600, True),
    "cocaya": ("Men", 850, None, False), "glamour": ("Men", 850, 750, True),
    "limora": ("Men", 800, 650, True), "omerta": ("Men", 800, 600, True),
    "primal": ("Men", 750, 600, True), "sky": ("Men", 750, 600, True),
    "toxic": ("Men", 750, 600, True), "vim": ("Men", 750, 550, True),
    "wahg": ("Men", 800, 650, True),
    "bonbon": ("Women", 750, None, False), "bonita": ("Women", 750, 650, True),
    "ego": ("Women", 750, 600, True), "flirty": ("Women", 750, 550, True),
    "lush-blush": ("Women", 750, 600, True), "sweet-fire": ("Women", 750, 550, True),
    "champagne": ("Unisex", 750, 550, True), "luliva": ("Unisex", 850, None, False),
    "rozella": ("Unisex", 850, 650, True),
}

session = requests.Session()
session.headers["User-Agent"] = "Mozilla/5.0 (compatible; KukoAlmaDataExport/1.0)"


def html_to_text(h: str) -> str:
    h = re.sub(r"<br\s*/?>", "\n", h or "", flags=re.I)
    h = re.sub(r"</(p|div|li|h[1-6])>", "\n\n", h, flags=re.I)
    h = re.sub(r"<[^>]+>", "", h)
    text = html.unescape(h)
    text = "\n".join(line.strip() for line in text.splitlines())
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def parse_notes(text: str) -> dict:
    """Best-effort extraction of Top/Middle/Base notes + season block."""
    notes = {"top": None, "middle": None, "base": None, "season_suitability": None}
    patterns = {
        "top": r"Top Notes\s*\n(.+?)(?=\n[^\n]*Middle Notes|\n[^\n]*Base Notes|\n[^\n]*Season Suitability|\Z)",
        "middle": r"Middle Notes\s*\n(.+?)(?=\n[^\n]*Base Notes|\n[^\n]*Season Suitability|\Z)",
        "base": r"Base Notes\s*\n(.+?)(?=\n[^\n]*Season Suitability|\Z)",
        "season_suitability": r"Season Suitability\s*\n(.+)\Z",
    }
    for key, pat in patterns.items():
        m = re.search(pat, text, flags=re.S)
        if m:
            val = re.sub(r"\s*\n\s*", " ", m.group(1)).strip(" ,")
            val = re.sub(r"\s{2,}", " ", val)
            notes[key] = val or None
    return notes


def fetch_inspired_by() -> dict:
    mapping = {}
    for cat_slug in CATEGORY_PAGES.values():
        r = session.get(f"{BASE}/?product_cat={cat_slug}", timeout=30)
        r.raise_for_status()
        for slug, _name, inspired in re.findall(
            r'\?product=([a-z0-9-]+)"[^>]*>([^<]+)</a></h2>\s*'
            r'<div class="kuko-inspired-by"[^>]*>([^<]*)</div>',
            r.text,
        ):
            inspired = html.unescape(inspired).strip()
            inspired = re.sub(r"^Inspired By\s*", "", inspired, flags=re.I).strip()
            mapping[slug] = inspired or None
    return mapping


def money(minor: str, unit: int):
    value = int(minor) / (10 ** unit)
    return int(value) if value == int(value) else value


def main():
    IMG_DIR.mkdir(parents=True, exist_ok=True)
    for old in IMG_DIR.iterdir():
        if old.is_file():
            old.unlink()

    r = session.get(
        f"{BASE}/?rest_route=/wc/store/v1/products&per_page=100", timeout=30
    )
    r.raise_for_status()
    raw_products = r.json()
    inspired_map = fetch_inspired_by()

    products = []
    for p in raw_products:
        cats = [c["name"].replace(" Fragrances", "").strip() for c in p.get("categories", [])]
        category = cats[0] if cats else None
        prices = p["prices"]
        unit = prices.get("currency_minor_unit", 2)
        regular = money(prices["regular_price"], unit)
        sale = money(prices["sale_price"], unit) if p.get("on_sale") else None
        if sale is not None and sale >= regular:
            sale = None
        desc_text = html_to_text(p.get("description") or "")
        short_text = html_to_text(p.get("short_description") or "")

        images = []
        for i, img in enumerate(p.get("images", []), start=1):
            src = img["src"]  # original full-size URL from the Store API
            ext = Path(urlparse(src).path).suffix.lower() or ".jpg"
            filename = f"{p['slug']}-{i:02d}{ext}"
            resp = session.get(src, timeout=60)
            resp.raise_for_status()
            data = resp.content
            with Image.open(io.BytesIO(data)) as im:
                im.verify()
            with Image.open(io.BytesIO(data)) as im:
                fmt, (width, height) = im.format, im.size
            (IMG_DIR / filename).write_bytes(data)
            images.append({
                "file": f"images/{filename}",
                "filename": filename,
                "source_url": src,
                "alt": img.get("alt") or "",
                "format": fmt,
                "width": width,
                "height": height,
                "size_bytes": len(data),
                "sha256": hashlib.sha256(data).hexdigest(),
                "is_primary": i == 1,
                "sort_order": i,
            })

        products.append({
            "name": html.unescape(p["name"]),
            "slug": p["slug"],
            "category": category,
            "inspired_by": inspired_map.get(p["slug"]),
            "regular_price_egp": regular,
            "sale_price_egp": sale,
            "currency": prices.get("currency_code", "EGP"),
            "on_sale": bool(p.get("on_sale")),
            "stock_status": "in_stock" if p.get("is_in_stock") else "sold_out",
            "stock_quantity": p.get("low_stock_remaining"),  # null unless site shows it
            "sku": p.get("sku") or None,
            "short_description": short_text,
            "description": desc_text,
            "description_html": p.get("description") or "",
            "fragrance_notes": parse_notes(desc_text),
            "old_product_url": p.get("permalink"),
            "woocommerce_id": p.get("id"),
            "images": images,
        })

    products.sort(key=lambda x: (CATEGORY_ORDER.get(x["category"], 99), x["name"].lower()))

    counts = {c: sum(1 for x in products if x["category"] == c) for c in CATEGORY_ORDER}
    image_count = sum(len(x["images"]) for x in products)
    exported_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    payload = {
        "metadata": {
            "source_site": BASE,
            "source_api": f"{BASE}/?rest_route=/wc/store/v1/products&per_page=100",
            "exported_at_utc": exported_at,
            "currency": "EGP",
            "product_count": len(products),
            "category_counts": counts,
            "image_count": image_count,
            "notes": "Prices in EGP as shown on site. stock_quantity is null unless the site displays it. Empty fields were empty on the site; nothing invented.",
        },
        "products": products,
    }
    (OUT / "products.json").write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    with open(OUT / "products.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["name", "slug", "category", "inspired_by", "regular_price_egp",
                    "sale_price_egp", "currency", "stock_status", "stock_quantity",
                    "short_description", "description", "old_product_url",
                    "image_files", "image_source_urls"])
        for x in products:
            w.writerow([x["name"], x["slug"], x["category"], x["inspired_by"] or "",
                        x["regular_price_egp"], x["sale_price_egp"] if x["sale_price_egp"] is not None else "",
                        x["currency"], x["stock_status"],
                        x["stock_quantity"] if x["stock_quantity"] is not None else "",
                        x["short_description"], x["description"], x["old_product_url"],
                        ";".join(i["file"] for i in x["images"]),
                        ";".join(i["source_url"] for i in x["images"])])

    # Diff vs expected
    diffs = []
    seen = {x["slug"]: x for x in products}
    for slug, (cat, reg, sale, in_stock) in EXPECTED.items():
        x = seen.get(slug)
        if not x:
            diffs.append(f"- `{slug}`: MISSING from live site (expected {cat}, {reg} EGP)")
            continue
        if x["category"] != cat:
            diffs.append(f"- `{slug}`: category {x['category']} (expected {cat})")
        if x["regular_price_egp"] != reg:
            diffs.append(f"- `{slug}`: regular price {x['regular_price_egp']} EGP (expected {reg})")
        if x["sale_price_egp"] != sale:
            diffs.append(f"- `{slug}`: sale price {x['sale_price_egp']} (expected {sale})")
        if (x["stock_status"] == "in_stock") != in_stock:
            diffs.append(f"- `{slug}`: stock {x['stock_status']} (expected {'in_stock' if in_stock else 'sold_out'})")
    for slug in seen:
        if slug not in EXPECTED:
            diffs.append(f"- `{slug}`: NEW product not in the 2026-12-17 list")

    missing_short = [x["name"] for x in products if not x["short_description"]]
    missing_desc = [x["name"] for x in products if not x["description"]]
    missing_inspired = [x["name"] for x in products if not x["inspired_by"]]
    missing_images = [x["name"] for x in products if not x["images"]]
    sold_out = [x["name"] for x in products if x["stock_status"] == "sold_out"]

    readme = f"""# KUKO ALMA — catalogue data package

Exported {exported_at} (UTC) from the public site {BASE}, read-only, no login.
Reproduce with `python3 export_kukoalma.py` (needs `requests` + `Pillow`).

## What was scanned

- WooCommerce Store API: `{BASE}/?rest_route=/wc/store/v1/products&per_page=100`
  (the pretty `/wp-json/...` route returns the homepage on this site; `rest_route` works).
- Category pages for the custom "Inspired By ..." line, which the API does not expose:
  Men `?product_cat=men-fragrances`, Women `?product_cat=women-fragrances`,
  Unisex `?product_cat=unisex-fragrances-2`. Spelling preserved exactly as on site
  (e.g. "Erpapura", "Invectus", "Stronger with you Intensly", "Tomford Black Orchid").

## Contents

- `products.json` — seed-ready structured data (metadata + products array).
- `products.csv` — same core fields for human review.
- `images/` — {image_count} product images, original full size, original format.
- `export_kukoalma.py` — the export script.

## Counts

- Products: **{len(products)}** — Men {counts.get('Men', 0)}, Women {counts.get('Women', 0)}, Unisex {counts.get('Unisex', 0)}
- Images: **{image_count}** ({image_count // max(len(products),1)} per product)
- Sold out: {", ".join(sold_out) if sold_out else "none"}

## Image renaming

Every image was downloaded from its original full-size URL (Store API `images[].src`,
not the 300px thumbnails), kept in its original format without recompression, verified
as a valid image, and renamed to fit its perfume:

`images/<product-slug>-01.<ext>`, `images/<product-slug>-02.<ext>`, … in gallery order
(`-01` is the primary/featured image). Original source URL, dimensions, file size and
SHA-256 for each file are recorded in `products.json` under `products[].images[]`.

## Differences vs the 2026-12-17 verified list (plan §3)

{chr(10).join(diffs) if diffs else "None. Names, categories, prices, sale prices and stock status all match the verified list."}

## Missing / empty fields — owner input needed

Nothing below was invented; empty means empty on the live site.

- Short description empty for {len(missing_short)} of {len(products)} products: {", ".join(missing_short) if missing_short else "none"}.
  (Full descriptions exist for all products{"" if not missing_desc else " except: " + ", ".join(missing_desc)} and include notes + season suitability.)
- No "Inspired by" line on site for: {", ".join(missing_inspired) if missing_inspired else "none"}.
- Products with no images: {", ".join(missing_images) if missing_images else "none"}.
- Stock quantities are not shown on the site (`stock_quantity: null` everywhere) — owner must confirm quantities before launch; sold-out items should seed with stock 0.
- Bottle size (ml) is not stated in the site text — owner to confirm (the Baron bottle label in its product image reads "Extrait de Parfum 50ml"; not assumed for all products).
- SKUs are empty on the site.

## How an agent should seed this into the new project

Follow `../KUKOALMA_AGENT_PLAN.md` §3 (catalogue), §7 (schema) and §10 (migration):

1. Read `products.json`. Create categories Men/Women/Unisex, then products with
   `price` = `regular_price_egp` × 100 and `sale_price` = `sale_price_egp` × 100
   (integer piasters; `sale_price` null when not on sale).
2. Map `inspired_by`, `description` (plain text; `description_html` is the original
   WooCommerce HTML if needed), `fragrance_notes.top/middle/base`, and slug as-is
   so new URLs stay `/product/<slug>`.
3. Upload `images/<slug>-NN.<ext>` to R2 under `products/<slug>/`, preserving order;
   `-01` is primary. Convert to WebP at upload time per plan §4 if desired — the
   files here are untouched originals.
4. Seed stock: sold-out → 0; in-stock → owner-confirmed quantity (do not guess).
5. Build redirects from each `old_product_url` to `/product/<slug>` (plan §10).
6. Diff the seeded catalogue against `products.csv` before launch sign-off.
"""
    (OUT / "README.md").write_text(readme, encoding="utf-8")

    zip_path = OUT.parent / "kukoalma-data.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
        for path in sorted(OUT.rglob("*")):
            if path.is_file():
                z.write(path, arcname=f"kukoalma-data/{path.relative_to(OUT)}")

    print(json.dumps({
        "products": len(products), "counts": counts, "images": image_count,
        "sold_out": sold_out, "missing_short_description": missing_short,
        "missing_description": missing_desc, "missing_inspired_by": missing_inspired,
        "missing_images": missing_images, "diffs": diffs,
        "zip": str(zip_path), "zip_bytes": zip_path.stat().st_size,
    }, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
