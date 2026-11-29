// WAYANG DUEL — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ into the output directory
// and writes dossier.json there with the vendored make.fun library, so the
// grader can read the game, its screenshots and their summary in one place.
//
// Run it locally the way the grader does, with MAKEFUN_OUTPUT_DIR standing
// in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every plain file under `dir`, as paths relative to it. */
function walkFiles(dir, base = '') {
  const found = [];
  for (const entry of readdirSync(join(dir, base), { withFileTypes: true })) {
    const rel = base === '' ? entry.name : `${base}/${entry.name}`;
    if (entry.isDirectory()) found.push(...walkFiles(dir, rel));
    else if (entry.isFile()) found.push(rel);
  }
  return found;
}

/** Plain-language reasons the hand-in would be refused, before buildDossier runs. */
function refusalLines() {
  const lines = [];
  const gameDir = join(here, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) lines.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
  const gameFiles = existsSync(gameDir) ? walkFiles(gameDir) : [];
  const gameBytes = gameFiles.reduce((sum, f) => sum + lstatSync(join(gameDir, f)).size, 0);
  if (gameFiles.length > 993) lines.push(`dossier cap: game/ has ${gameFiles.length} files and directories (max 993)`);
  if (gameBytes > 50331648) lines.push(`dossier cap: game/'s files come to ${gameBytes} bytes (max 50331648)`);
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) {
    lines.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length === 0) lines.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > 4) lines.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      const size = lstatSync(path).size;
      if (size > DOSSIER_MAX_BYTES) lines.push(`dossier cap: screenshots/${name} is ${size} bytes (max ${DOSSIER_MAX_BYTES})`);
      const head = readFileSync(path).subarray(0, 8);
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) lines.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return lines;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`WAYANG DUEL handed in: game/ + screenshots/ + dossier.json written to ${out}`);
} catch (err) {
  const lines = refusalLines();
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const line of lines) console.error(`  ${line}`);
  console.error(`(limits: at most ${DOSSIER_MAX_IMAGES} screenshots, ${DOSSIER_MAX_BYTES} bytes each)`);
  process.exitCode = 1;
}
