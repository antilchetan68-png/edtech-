// Kept so the command of versions 1.0 and 1.1 still works. The chain is in run.mjs now:
//   node scripts/build.mjs <episode> [flags]   =   node run.mjs make <episode> [flags]
// Flags: --from <seconds> --to <seconds> --name <file name> --force --no-sound --no-music --no-sfx --music <dB> --sound-only
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const r = spawnSync(process.execPath, [path.join(root, "run.mjs"), "make", ...process.argv.slice(2)], { stdio: "inherit", cwd: root });
process.exit(r.status ?? 1);
