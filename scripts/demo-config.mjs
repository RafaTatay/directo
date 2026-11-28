// Builds what the demo deploys from: wrangler.demo.jsonc (from templates/wrangler.jsonc) and .demo-build/src, a copy of src/
// with the demo's own brand (ORIGIN, @directo.demo, "Directo Demo"), so the owner's real src/brand.ts is never touched.
// Called by scripts/demo.sh:  node scripts/demo-config.mjs --d1-id <id> --origin <url>
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const at = (...p) => join(root, ...p);
const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const d1Id = arg("d1-id");
const origin = arg("origin");
if (!d1Id || !origin) throw new Error("usage: demo-config.mjs --d1-id <id> --origin <url>");

const must = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`templates changed: "${from}" not found; update scripts/demo-config.mjs`);
  return text.replaceAll(from, to);
};

// wrangler.demo.jsonc
let w = readFileSync(at("templates", "wrangler.jsonc"), "utf8");
w = must(w, '"name": "directo"', '"name": "directo-demo"');
w = must(w, '"main": "src/index.ts"', '"main": ".demo-build/src/index.ts"');
w = must(w, '"database_name": "directo"', '"database_name": "directo-demo"');
w = must(w, "REPLACE_D1_DATABASE_ID", d1Id);
w = must(w, '"queue": "directo-send"', '"queue": "directo-demo-send"');
// No Workers AI in the demo (the AI never runs); the sample photos, videos and voice notes are static assets instead.
w = must(w, '// Workers AI: Deepgram/Whisper transcribe voice notes (src/media.ts).\n  "ai": { "binding": "AI" },', '// The sample photos, videos and voice notes (demo/public), served by the Worker. No Workers AI in the demo.\n  "assets": { "directory": "demo/public", "binding": "ASSETS" },');
w = must(w, '"vars": {', '"vars": {\n    // The only place DEMO is ever set: this generated file. Setup and the real config never do.\n    "DEMO": "1",');
w = must(w, "https://REPLACE_YOUR_LINK", "https://example.com/guide");
w = must(w, "REPLACE_INSTAGRAM_APP_ID", "demo");
w = must(w, '"TYPING": "true"', '"TYPING": "false"');
if (/REPLACE/.test(w.replace(/\/\/.*$/gm, ""))) throw new Error("a REPLACE marker is left in the demo config");
writeFileSync(at("wrangler.demo.jsonc"), `// BUILT by scripts/demo.sh (scripts/demo-config.mjs) from templates/wrangler.jsonc. Git-ignored; edit the script, not this file.\n${w}`);

// .demo-build/src: src with the demo brand
rmSync(at(".demo-build"), { recursive: true, force: true });
mkdirSync(at(".demo-build"), { recursive: true });
cpSync(at("src"), at(".demo-build", "src"), { recursive: true });
for (const f of ["prompt.ts", "knowledge.ts"]) if (!existsSync(at(".demo-build", "src", f))) copyFileSync(at("templates", f), at(".demo-build", "src", f));
let b = readFileSync(at("templates", "brand.ts"), "utf8");
b = must(b, "https://directo.REPLACE-SUBDOMAIN.workers.dev", origin);
b = must(b, "REPLACE_IG_HANDLE", "directo.demo");
b = must(b, "REPLACE_BUSINESS_NAME", "Directo Demo");
b = must(b, "REPLACE_WEBSITE", "example.com");
b = must(b, "REPLACE_CONTACT_EMAIL", "demo@example.com");
b = must(b, "REPLACE_COMMUNITY_NAME", "Directo Demo");
b = must(b, '["REPLACE-SKOOL-SLUG"]', "[]");
writeFileSync(at(".demo-build", "src", "brand.ts"), `// BUILT by scripts/demo-config.mjs for the demo deploy. Never the owner's src/brand.ts.\n${b}`);
console.log(`demo config ready: wrangler.demo.jsonc, .demo-build/src (origin ${origin})`);
