import path from "node:path";
import { fileURLToPath } from "node:url";
import { unstable_readConfig } from "wrangler";

/** Checks shared by every script that can write to production. */

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export const CONFIRMATION = "kukoalma-production";

/** Stops unless the caller typed the confirmation and wrangler.jsonc holds real ids. */
export function requireProduction(args: string[]): void {
  const at = args.indexOf("--confirm");
  if (at === -1 || args[at + 1] !== CONFIRMATION) {
    throw new Error(
      `Refusing to touch production without "--confirm ${CONFIRMATION}" (owner approval needed).`,
    );
  }
  const config = unstable_readConfig({
    config: path.join(root, "wrangler.jsonc"),
    env: "production",
  });
  const ids = [
    ...config.d1_databases.map((d) => d.database_id),
    ...config.kv_namespaces.map((k) => k.id),
  ];
  if (ids.length === 0 || ids.some((id) => !id || id.startsWith("REPLACE_WITH_"))) {
    throw new Error("Refusing: wrangler.jsonc still has placeholder production ids.");
  }
}
