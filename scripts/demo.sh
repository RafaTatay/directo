#!/usr/bin/env bash
# The public demo: a separate Worker (directo-demo) with sample data that never talks to Instagram, Meta or Anthropic.
# Only the generated wrangler.demo.jsonc sets DEMO=1; the real install's config and brand are never touched.
#
#   npm run demo:deploy   # creates the D1 database + queue if missing, loads the sample data the first time, deploys
#   npm run demo:reset    # wipes the remote demo database and loads fresh sample data (no redeploy)
#   npm run demo:local    # the same on http://localhost:8792 (a local database in .wrangler/demo; --reset rebuilds it)
#
# The demo's address is https://directo-demo.<your workers.dev subdomain>.workers.dev: the subdomain is read from
# directo.config.json's "url", or set DEMO_ORIGIN=https://... yourself.
set -euo pipefail
cd "$(dirname "$0")/.."
MODE="${1:-deploy}"; shift || true
NAME=directo-demo
QUEUE=directo-demo-send
BUILD=.demo-build
LOCAL_DIR=.wrangler/demo
[ -d node_modules ] || npm install --no-audit --no-fund
mkdir -p "$BUILD"

# Schema, every migration (sorted bytewise, as setup does), then the sample data, as one list of files.
sql_files() {
  echo schema.sql
  ls migrations/*.sql | LC_ALL=C sort
  echo "$BUILD/seed.sql"
}
make_seed() { node scripts/demo-seed.mjs > "$BUILD/seed.sql"; }

origin() {
  if [ -n "${DEMO_ORIGIN:-}" ]; then echo "$DEMO_ORIGIN"; return; fi
  node -e '
    let sub = "";
    try { sub = new URL(require("./directo.config.json").url).hostname.split(".")[1] || ""; } catch {}
    if (!sub) { console.error("Set DEMO_ORIGIN=https://directo-demo.<your-subdomain>.workers.dev"); process.exit(1); }
    console.log(`https://directo-demo.${sub}.workers.dev`);'
}

# ---------- local ----------
if [ "$MODE" = "local" ]; then
  [ "${1:-}" = "--reset" ] && rm -rf "$LOCAL_DIR"
  node scripts/demo-config.mjs --d1-id "00000000-0000-0000-0000-000000000000" --origin "http://localhost:8792"
  if [ ! -f "$LOCAL_DIR/seeded" ]; then
    rm -rf "$LOCAL_DIR" && mkdir -p "$LOCAL_DIR"
    make_seed
    for f in $(sql_files); do npx wrangler d1 execute "$NAME" -c wrangler.demo.jsonc --local --persist-to "$LOCAL_DIR" -y --file "$f" >/dev/null; done
    touch "$LOCAL_DIR/seeded"
  fi
  exec npx wrangler dev -c wrangler.demo.jsonc --local --port 8792 --persist-to "$LOCAL_DIR" --test-scheduled
fi

# ---------- remote ----------
d1_id() {
  npx wrangler d1 list --json 2>/dev/null | node -e '
    let s = ""; process.stdin.on("data", (c) => (s += c)).on("end", () => {
      const d = JSON.parse(s).find((x) => x.name === process.argv[1]);
      console.log(d ? d.uuid : "");
    });' "$NAME"
}
ID="$(d1_id)"
if [ -z "$ID" ]; then
  echo "Creating D1 database $NAME ..."
  npx wrangler d1 create "$NAME" >/dev/null
  ID="$(d1_id)"
fi
[ -n "$ID" ] || { echo "Could not find or create the D1 database $NAME." >&2; exit 1; }
if ! npx wrangler queues list 2>/dev/null | grep -q "$QUEUE"; then
  echo "Creating queue $QUEUE ..."
  npx wrangler queues create "$QUEUE"
fi
node scripts/demo-config.mjs --d1-id "$ID" --origin "$(origin)"
run() { npx wrangler d1 execute "$NAME" -c wrangler.demo.jsonc --remote -y "$@"; }
has_data() { run --json --command "SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'leads'" 2>/dev/null | node -e '
  let s = ""; process.stdin.on("data", (c) => (s += c)).on("end", () => { try { console.log(JSON.parse(s)[0].results[0].n); } catch { console.log(0); } });'; }
load() {
  make_seed
  for f in $(sql_files); do echo "  $f"; run --file "$f" >/dev/null; done
}
wipe() {
  # Every trigger, then every table (their indexes go with them).
  run --json --command "SELECT type, name FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND type IN ('trigger', 'table')" | node -e '
    let s = ""; process.stdin.on("data", (c) => (s += c)).on("end", () => {
      const rows = JSON.parse(s)[0].results;
      const drops = [...rows.filter((r) => r.type === "trigger"), ...rows.filter((r) => r.type === "table")].map((r) => `DROP ${r.type.toUpperCase()} IF EXISTS "${r.name}";`);
      process.stdout.write(drops.join("\n"));
    });' > "$BUILD/wipe.sql"
  [ -s "$BUILD/wipe.sql" ] && run --file "$BUILD/wipe.sql" >/dev/null
  return 0
}

if [ "$MODE" = "reset" ]; then
  echo "Resetting the remote demo database ..."
  wipe
  load
  echo "Done: fresh sample data in $NAME."
  exit 0
fi

if [ "$(has_data)" = "0" ]; then
  echo "Loading the sample data (first time) ..."
  load
fi
exec npx wrangler deploy -c wrangler.demo.jsonc
