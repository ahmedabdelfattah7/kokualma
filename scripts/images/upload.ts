import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Uploads generated WebP variants to the IMAGES KV namespace: `--local` for the emulation
 * on this computer, `--staging` for the staging namespace (needs `wrangler login`).
 */

interface Manifest {
  images: { variants: { key: string; file: string }[] }[];
}

const TARGETS = {
  "--local": ["--local"],
  "--staging": ["--env", "staging", "--remote"],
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
const entries = manifest.images
  .flatMap((image) => image.variants)
  .map((variant) => ({
    key: variant.key,
    value: readFileSync(path.resolve(root, variant.file)).toString("base64"),
    base64: true,
    metadata: { contentType: "image/webp" },
  }));

const folder = mkdtempSync(path.join(tmpdir(), "kukoalma-images-"));
try {
  const file = path.join(folder, "bulk.json");
  writeFileSync(file, JSON.stringify(entries));
  execFileSync(
    "pnpm",
    ["exec", "wrangler", "kv", "bulk", "put", file, "--binding=IMAGES", ...target],
    { cwd: root, stdio: "inherit" },
  );
} finally {
  rmSync(folder, { recursive: true, force: true });
}
console.log(`uploaded ${entries.length} images`);
