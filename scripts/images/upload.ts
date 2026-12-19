import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { requireProduction, root } from "../production/guard.ts";

/**
 * Uploads generated WebP variants to the IMAGES KV namespace: `--local` for the emulation
 * on this computer, `--staging` for the staging namespace (needs `wrangler login`), or
 * `--production --confirm kukoalma-production` for production (owner approval needed).
 */

interface Manifest {
  images: { variants: { key: string; file: string }[] }[];
}

const TARGETS = {
  "--local": ["--local"],
  "--staging": ["--env", "staging", "--remote"],
  "--production": ["--env", "production", "--remote"],
} as const;

const args = process.argv.slice(2).filter((arg) => arg !== "--");
const name = args[0] as keyof typeof TARGETS;
const isProduction = name === "--production";
const target = TARGETS[name];
if (!target || args.length !== (isProduction ? 3 : 1)) {
  console.error(
    "Usage: upload.ts --local | --staging | --production --confirm kukoalma-production",
  );
  process.exit(1);
}
if (isProduction) {
  try {
    requireProduction(args);
  } catch (err) {
    console.error((err as Error).message);
    process.exit(1);
  }
}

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
