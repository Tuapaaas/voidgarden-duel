// VOIDGARDEN — Duel of the Star-Botanists · make.fun entry packager.
// The game itself is the static site in game/ (index.html + style.css +
// game.js, fully offline, no network requests, all art inline SVG).
// Running this file copies game/ and screenshots/ beside it into the
// output directory (MAKEFUN_OUTPUT_DIR, default /output) and writes
// dossier.json there with the vendored make.fun library, so the judge
// can read the entry. Paths resolve relative to this file, so it works
// from any working directory, including a read-only checkout.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The scorer's caps for this bounty: dossier text budget, at most four
// screenshots of 256 KiB each, and generous ceilings on the game tree.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
// Empty the output's CONTENTS only — the grader mounts /output as a
// volume, so removing the directory itself would fail; stale files from
// a previous run must not leak into this dossier either.
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}

cpSync(join(root, "game"), join(outDir, "game"), { recursive: true });
if (existsSync(join(root, "screenshots"))) {
  cpSync(join(root, "screenshots"), join(outDir, "screenshots"), { recursive: true });
}

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, "dossier.json"), dossier);
  const shots = existsSync(join(outDir, "screenshots")) ? readdirSync(join(outDir, "screenshots")).length : 0;
  console.log(`VOIDGARDEN dossier written to ${join(outDir, "dossier.json")} (${dossier.length} bytes, ${shots} screenshots)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
