import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  buildProductionSeedStatements,
  compareExportWithPlan,
  normalizeCatalogue,
  PRODUCTION_SEED_TABLES,
  type RawCatalogueExport,
} from "../../src/lib/catalogue.ts";
import { requireProduction, root } from "./guard.ts";

/**
 * First-time seed of an EMPTY production database (migrations applied first).
 *
 *   seed.ts --remote --confirm kukoalma-production   the real thing
 *   seed.ts --rehearse <folder>                      same steps on a throwaway local database
 */

const USAGE = "Usage: seed.ts --remote --confirm kukoalma-production | --rehearse <folder>";

function main(args: string[]): void {
  let target: string[];
  if (args[0] === "--remote") {
    requireProduction(args);
    target = ["--remote"];
  } else if (args[0] === "--rehearse" && args[1]) {
    target = ["--local", "--persist-to", path.resolve(args[1])];
  } else {
    throw new Error(USAGE);
  }

  const wrangler = (rest: string[]) =>
    execFileSync(
      "pnpm",
      ["exec", "wrangler", "d1", "execute", "DB", "--env", "production", ...target, ...rest],
      { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
    );

  // Any failure here (no schema, no login, unreadable answer) stops before writing.
  // One column per table: D1 rejects long UNION ALL chains.
  const counts = PRODUCTION_SEED_TABLES.map((t) => `(SELECT COUNT(*) FROM ${t}) AS ${t}`);
  const answer = wrangler(["--json", "--command", `SELECT ${counts.join(", ")}`]);
  const row = (JSON.parse(answer) as { results: Record<string, number>[] }[])[0]?.results[0];
  if (!row || PRODUCTION_SEED_TABLES.some((t) => typeof row[t] !== "number")) {
    throw new Error("Refusing: could not confirm that the database is empty.");
  }
  const occupied = PRODUCTION_SEED_TABLES.filter((t) => row[t] !== 0);
  if (occupied.length > 0) {
    throw new Error(
      `Refusing: the database is not empty (${occupied.map((t) => `${t}: ${row[t]}`).join(", ")}).`,
    );
  }

  const data = JSON.parse(
    readFileSync(path.join(root, "data", "catalogue-export.json"), "utf8"),
  ) as RawCatalogueExport;
  if (compareExportWithPlan(data).some((row) => row.issues.length > 0)) {
    throw new Error("Refusing: the catalogue export differs from plan §5 (pnpm catalogue:build).");
  }
  const sql = buildProductionSeedStatements(normalizeCatalogue(data))
    .map((statement) => `${statement};`)
    .join("\n\n");

  const folder = mkdtempSync(path.join(tmpdir(), "kukoalma-seed-"));
  try {
    const file = path.join(folder, "production-seed.sql");
    writeFileSync(file, sql);
    wrangler(["--file", file, "--yes"]);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  console.log("Seeded. Stock is 0 and delivery fees are empty: set both in the dashboard.");
}

try {
  main(process.argv.slice(2).filter((a) => a !== "--"));
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}
