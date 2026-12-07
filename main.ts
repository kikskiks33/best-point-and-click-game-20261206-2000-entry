// main.ts — hands "The Last Light of Tanjung Senja" in to make.fun.
//
// The game itself is plain static files under game/ (game/index.html and
// its modules, no library, no network). This program copies game/ and
// screenshots/ beside it into /output and writes /output/dossier.json, the
// summary the judge reads, with the vendored make.fun library.
//
// Run it locally the way the grader does, with MAKEFUN_OUTPUT_DIR standing
// in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces (gate.json in the kit): the dossier text is
// capped at 160 KiB, screenshots at 4 files of 256 KiB, game/ at 993
// entries and 48 MiB, and no path under game/ over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: DOSSIER_MAX_BYTES },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

function countTree(dir: string): { entries: number; bytes: number } {
  let entries = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    for (const e of readdirSync(cur, { withFileTypes: true })) {
      entries += 1;
      const p = join(cur, e.name);
      if (e.isDirectory()) stack.push(p);
      else if (e.isFile()) bytes += lstatSync(p).size;
    }
  }
  return { entries, bytes };
}

// Screenshot dimensions straight from the file header, so a shot that
// breaks the gate's size rules is caught here, not on the site: PNG keeps
// width/height at bytes 16-24, JPEG in its first SOF marker.
function shotDimensions(path: string): { w: number; h: number } | null {
  const buf = readFileSync(path);
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length >= 24 && buf.subarray(0, 8).equals(pngMagic)) {
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  }
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let off = 2;
    while (off + 9 < buf.length) {
      if (buf[off] !== 0xff) break;
      const marker = buf[off + 1];
      const len = buf.readUInt16BE(off + 2);
      if (marker >= 0xc0 && marker <= 0xc3 && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { w: buf.readUInt16BE(off + 7), h: buf.readUInt16BE(off + 5) };
      }
      off += 2 + len;
    }
  }
  return null;
}

function checkShots(dir: string): string[] {
  const problems: string[] = [];
  const names = readdirSync(dir).filter((n) => !n.startsWith('.')).sort();
  if (names.length < 3 || names.length > 4) {
    problems.push(`screenshots/ holds ${names.length} image(s), the gate wants 3 or 4`);
  }
  for (const name of names) {
    const p = join(dir, name);
    const bytes = lstatSync(p).size;
    if (bytes > DOSSIER_MAX_BYTES) problems.push(`screenshots/${name} is ${bytes} bytes (max ${DOSSIER_MAX_BYTES})`);
    const dim = shotDimensions(p);
    if (!dim) problems.push(`screenshots/${name} is neither a PNG nor a JPEG I can read`);
    else if (Math.max(dim.w, dim.h) > 1280 || Math.min(dim.w, dim.h) < 480) {
      problems.push(`screenshots/${name} is ${dim.w}x${dim.h} (long side max 1280, short side min 480)`);
    } else {
      console.log(`main.ts: ${name} is ${dim.w}x${dim.h}, ${bytes} bytes`);
    }
  }
  return problems;
}

mkdirSync(outDir, { recursive: true });
copyTree(join(repoRoot, 'game'), join(outDir, 'game'));
if (existsSync(join(repoRoot, 'screenshots'))) {
  copyTree(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));
} else {
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
}

const gameStats = countTree(join(outDir, 'game'));
const shotFiles = existsSync(join(outDir, 'screenshots'))
  ? readdirSync(join(outDir, 'screenshots')).filter((n) => !n.startsWith('.'))
  : [];
console.log(
  `main.ts: game/ has ${gameStats.entries} entries, ${gameStats.bytes} bytes; ` +
    `${shotFiles.length} screenshot(s): ${shotFiles.join(', ')}`,
);

const indexPath = join(outDir, 'game', 'index.html');
const shotProblems = checkShots(join(outDir, 'screenshots'));
for (const p of shotProblems) console.error(`main.ts: ${p}`);
if (shotProblems.length > 0) process.exitCode = 1;
if (!existsSync(indexPath)) {
  console.error('main.ts: game/index.html is missing — the page a browser opens');
  process.exitCode = 1;
} else if (lstatSync(indexPath).size > INDEX_HTML_MAX_BYTES) {
  console.error(`main.ts: game/index.html is over ${INDEX_HTML_MAX_BYTES} bytes`);
  process.exitCode = 1;
}

if (process.exitCode !== 1) {
  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
    console.log('main.ts: dossier.json written');
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      console.error(
        `main.ts: caps are ${DOSSIER_MAX_IMAGES} screenshots of ${DOSSIER_MAX_BYTES} bytes, ` +
          `game/ ${caps.game_max_files} entries / ${caps.game_max_bytes} bytes`,
      );
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}
