// main.ts — hands the Loomwords entry in. It copies this repository's
// game/ and screenshots/ into the output directory and writes
// dossier.json there, using buildDossier from the vendored make.fun
// library (vendor/makefun-game.ts). Node 22, standard library only.
//
// Local check:  mkdir -p /tmp/wordgame-out && MAKEFUN_OUTPUT_DIR=/tmp/wordgame-out node main.ts
// In the grader MAKEFUN_OUTPUT_DIR is unset and /output is used.

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES } from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The caps the gate scorer enforces: 160 KiB of dossier text, at most
// 4 screenshots of 256 KiB each, game/ at most 993 entries / 48 MiB,
// no path under game/ longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(here, "game"), join(outDir, "game"), { recursive: true });
mkdirSync(join(outDir, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(outDir, "screenshots"), { recursive: true });
}

try {
  writeFileSync(join(outDir, "dossier.json"), buildDossier(outDir, caps));
  console.log("dossier.json written to " + outDir);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(reportAllRefusals(outDir, caps, err));
  process.exitCode = 1;
}

// ---- refusal reporting ----
// buildDossier stops at the first problem it meets. These helpers re-walk
// game/ and screenshots/ and list every problem, so a local run shows
// them all at once instead of one at a time.

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function listDir(path: string, shown: string, found: string[]) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    found.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

function allRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const num = (v: number): string => v.toLocaleString("en-US");

  // game/ tree: plain files and directories only, within the entry/size caps.
  const gameDir = join(dir, "game");
  if (!isDir(gameDir)) {
    found.push("dossier: game/ is missing or not a directory (it holds the static game, index.html at its root)");
  } else {
    const files: { path: string; bytes: number }[] = [];
    const dirs: string[] = [];
    const longPaths: string[] = [];
    const perTop = new Map<string, number>();
    let entries = 0;
    const stack: string[] = [""];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      const shown = rel === "" ? "game/" : `game/${rel}/`;
      for (const entry of listDir(rel === "" ? gameDir : join(gameDir, rel), shown, found)) {
        const path = rel === "" ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) {
          longPaths.push(`dossier cap: game/${path} is a path of ${num(Buffer.byteLength(path))} bytes (max ${num(GAME_PATH_MAX_BYTES)})`);
        }
        entries++;
        const top = path.split("/")[0]!;
        const st = lstatSync(join(gameDir, path));
        if (st.isDirectory()) {
          dirs.push(path);
          stack.push(path);
        } else if (st.isFile()) {
          files.push({ path, bytes: st.size });
        } else {
          found.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
        }
        if (rel !== "") perTop.set(top, (perTop.get(top) ?? 0) + 1);
      }
    }
    found.push(...longPaths.slice(0, 5));
    if (longPaths.length > 5) found.push(`dossier cap: ... and ${num(longPaths.length - 5)} more paths under game/ over ${num(GAME_PATH_MAX_BYTES)} bytes`);
    if (entries > caps.game_max_files) {
      const biggest = [...perTop].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, n]) => `game/${top}/ (${num(n)})`);
      found.push(`dossier cap: game/ has ${num(entries)} files and directories (max ${num(caps.game_max_files)})${biggest.length ? `; the most in ${biggest.join(", ")}` : ""}`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > caps.game_max_bytes) {
      const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `game/${f.path} (${num(f.bytes)} bytes)`);
      found.push(`dossier cap: game/'s files come to ${num(total)} bytes (max ${num(caps.game_max_bytes)}); the largest: ${largest.join(", ")}`);
    }
    const index = files.find((f) => f.path === "index.html");
    if (dirs.includes("index.html")) found.push("dossier: game/index.html is a directory, not the page");
    else if (index === undefined) found.push("dossier: game/index.html is missing (the page a browser opens, at game/'s root)");
    else if (index.bytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: game/index.html is ${num(index.bytes)} bytes (max ${num(INDEX_HTML_MAX_BYTES)})`);
  }

  // screenshots/: plain PNG/JPEG files within the count and size caps.
  const shotsDir = join(dir, "screenshots");
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    found.push("dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)");
  } else {
    const shots = listDir(shotsDir, "screenshots/", found)
      .filter((e) => e.isFile() && !e.name.startsWith("."))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push("dossier: screenshots/ holds no image (the first by name is the cover)");
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${num(shots.length)} files (max ${num(maxShots)}): ${shots.join(", ")}`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      if (lstatSync(path).size > maxShotBytes) {
        found.push(`dossier cap: screenshots/${name} is ${num(lstatSync(path).size)} bytes (max ${num(maxShotBytes)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, "r");
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  return found;
}

function reportAllRefusals(dir: string, caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = allRefusals(dir, caps);
  } catch {
    // A file vanished mid-walk; buildDossier's own words below still say why.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? "1 reason" : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join("\n");
}
