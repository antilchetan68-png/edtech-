// Kept so the commands of versions 1.0 and 1.1 still work. Everything is in run.mjs now:
//   node scripts/setup.mjs            = node run.mjs check
//   node scripts/setup.mjs --install  = node run.mjs setup
//   node scripts/setup.mjs --example  = node run.mjs example
//   node scripts/setup.mjs --clip     = node run.mjs example --clip
//   node scripts/setup.mjs --test     = node run.mjs example --test
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const map = { "": ["check"], "--install": ["setup"], "--example": ["example"], "--clip": ["example", "--clip"], "--test": ["example", "--test"] };
const args = map[process.argv[2] ?? ""];
if (!args) { console.log("usage: node run.mjs check | setup | example | example --clip | example --test"); process.exit(1); }
const r = spawnSync(process.execPath, [path.join(root, "run.mjs"), ...args], { stdio: "inherit", cwd: root });
process.exit(r.status ?? 1);
