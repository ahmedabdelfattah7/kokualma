#!/bin/sh
# Exports a D1 database to backups/ (git-ignored). The file holds customer data: keep it private.
# Usage: pnpm db:backup staging        (or "local")
set -eu
cd "$(dirname "$0")/.."
mkdir -p backups
chmod 700 backups
file="backups/kukoalma-$1-$(date -u +%Y%m%dT%H%M%SZ).sql"
if [ "$1" = local ]; then target="--local"; else target="--env $1 --remote"; fi

# Schema and data are exported separately and joined: a single export lists rows before
# the tables they refer to, and then cannot be restored.
umask 077
schema=$(mktemp) && data=$(mktemp)
trap 'rm -f "$schema" "$data"' EXIT
pnpm exec wrangler d1 export DB $target --no-data --output="$schema" >/dev/null
pnpm exec wrangler d1 export DB $target --no-schema --output="$data" >/dev/null
{ cat "$schema"; echo; echo "PRAGMA defer_foreign_keys = TRUE;"; cat "$data"; } >"$file"
echo "$file"
