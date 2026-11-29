// Tumbleforge hand-in — main.ts (Node 22, standard library only).
// Copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with buildDossier from
// vendor/makefun-game.ts. Outside the grader, MAKEFUN_OUTPUT_DIR stands
// in for /output. The run is deterministic: the same commit always writes
// the same bytes, because the copy is a plain recursive copy and the
// dossier is the library's canonical JSON of the same files.
import { cpSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function listFiles(dir: string, base = dir): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...listFiles(full, base));
    else if (entry.isFile()) found.push(full.slice(base.length + 1));
  }
  return found;
}

function main(): void {
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  for (const dir of [gameDir, shotsDir]) {
    if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) {
      throw new Error(`Tumbleforge hand-in: missing directory ${dir}`);
    }
  }
  mkdirSync(outDir, { recursive: true });
  cpSync(gameDir, join(outDir, 'game'), { recursive: true });
  cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

  const dossier = buildDossier(repoRoot, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 256 * 1024 },
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);

  const gameFiles = listFiles(join(outDir, 'game'));
  const shotFiles = listFiles(join(outDir, 'screenshots'));
  // The bounty asks for 3 or 4 screenshots; fail loudly instead of handing
  // in a short set that the gate would refuse.
  if (shotFiles.length < 3 || shotFiles.length > 4) {
    throw new Error(`Tumbleforge hand-in: expected 3-4 screenshots, found ${shotFiles.length}`);
  }
  const dossierBytes = statSync(join(outDir, 'dossier.json')).size;
  console.log(`Tumbleforge hand-in: ${gameFiles.length} game files, ${shotFiles.length} screenshots, dossier.json ${dossierBytes} bytes -> ${outDir}`);
}

main();
