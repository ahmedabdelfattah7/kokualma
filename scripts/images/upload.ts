import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Uploads generated WebP variants to the local R2 emulation (bucket kukoalma-images-local).
 * Staging/production uploads are intentionally not supported yet: they need the owner's
 * Cloudflare account and R2 activation (plan §4 preflight).
 */

const LOCAL_BUCKET = "kukoalma-images-local";
const CACHE_CONTROL = "public, max-age=31536000, immutable";

interface ManifestVariant {
  key: string;
  file: string;
}

interface ManifestImage {
  variants: ManifestVariant[];
}

interface Manifest {
  images: ManifestImage[];
}

const args = new Set(process.argv.slice(2));
if (!args.has("--local")) {
  console.error(
    "Only --local upload is supported in Phase 1. Staging R2 upload is blocked on owner preflight (Cloudflare account + R2 activation).",
  );
  process.exit(1);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const manifest = JSON.parse(
  readFileSync(path.join(root, "data", "generated", "images-manifest.json"), "utf8"),
) as Manifest;
const variants = manifest.images.flatMap((image) => image.variants);

function putObject(variant: ManifestVariant): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      "pnpm",
      [
        "exec",
        "wrangler",
        "r2",
        "object",
        "put",
        `${LOCAL_BUCKET}/${variant.key}`,
        `--file=${variant.file}`,
        "--local",
        "--content-type=image/webp",
        `--cache-control=${CACHE_CONTROL}`,
      ],
      { cwd: root, stdio: ["ignore", "pipe", "pipe"] },
    );
    let output = "";
    child.stdout.on("data", (chunk: Buffer) => (output += chunk.toString()));
    child.stderr.on("data", (chunk: Buffer) => (output += chunk.toString()));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else
        reject(new Error(`wrangler r2 object put failed for ${variant.key} (${code}):\n${output}`));
    });
  });
}

// Wrangler's local R2 state is SQLite-backed, so uploads must run sequentially
// (parallel wrangler processes fail with SQLITE_BUSY).
for (const [index, variant] of variants.entries()) {
  await putObject(variant);
  const uploaded = index + 1;
  if (uploaded % 20 === 0 || uploaded === variants.length) {
    console.log(`uploaded ${uploaded}/${variants.length}`);
  }
}
console.log(
  JSON.stringify(
    { bucket: LOCAL_BUCKET, uploaded: variants.length, objects: variants.length },
    null,
    2,
  ),
);
