import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Uploads generated WebP variants to R2: `--local` for the emulation on this computer,
 * `--staging` for the staging bucket (needs `wrangler login`).
 */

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

const TARGETS = {
  "--local": { bucket: "kukoalma-images-local", flag: "--local" },
  "--staging": { bucket: "kukoalma-images-staging", flag: "--remote" },
} as const;

const args = process.argv.slice(2);
const target = args.length === 1 ? TARGETS[args[0] as keyof typeof TARGETS] : undefined;
if (!target) {
  console.error("Usage: upload.ts --local | --staging");
  process.exit(1);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const manifest = JSON.parse(
  readFileSync(path.join(root, "data", "generated", "images-manifest.json"), "utf8"),
) as Manifest;
const variants = manifest.images.flatMap((image) => image.variants);

function putObject(variant: ManifestVariant): Promise<void> {
  const { bucket, flag } = target!;
  return new Promise((resolve, reject) => {
    const child = spawn(
      "pnpm",
      [
        "exec",
        "wrangler",
        "r2",
        "object",
        "put",
        `${bucket}/${variant.key}`,
        `--file=${variant.file}`,
        flag,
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
    { bucket: target.bucket, uploaded: variants.length, objects: variants.length },
    null,
    2,
  ),
);
