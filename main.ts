// TUMPUK Kart Racer — Deterministic make.fun program/v1 hand-in entrypoint (Node 22 stdlib only).
// Copies game/ and screenshots/ into /output (or MAKEFUN_OUTPUT_DIR) and emits /output/dossier.json.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const DEST_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SCORER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function assertArtifactsPresent(rootDir: string): void {
  const htmlEntry = join(rootDir, 'game', 'index.html');
  if (!existsSync(htmlEntry)) {
    throw new Error('Required static entrypoint game/index.html not found.');
  }
  const shotsFolder = join(rootDir, 'screenshots');
  if (!existsSync(shotsFolder)) {
    throw new Error('Required screenshots/ directory not found.');
  }
  const imageNames = readdirSync(shotsFolder)
    .filter((entry) => !entry.startsWith('.') && statSync(join(shotsFolder, entry)).isFile())
    .sort();
  if (imageNames.length < 3 || imageNames.length > 4) {
    throw new Error(`Expected 3 or 4 screenshot files, found ${imageNames.length}.`);
  }
}

function packageTumpukEntry(): void {
  assertArtifactsPresent(REPO_ROOT);
  mkdirSync(DEST_DIR, { recursive: true });
  cpSync(join(REPO_ROOT, 'game'), join(DEST_DIR, 'game'), { recursive: true });
  mkdirSync(join(DEST_DIR, 'screenshots'), { recursive: true });
  cpSync(join(REPO_ROOT, 'screenshots'), join(DEST_DIR, 'screenshots'), { recursive: true });

  const dossierPayload = buildDossier(DEST_DIR, SCORER_CAPS);
  writeFileSync(join(DEST_DIR, 'dossier.json'), dossierPayload);
}

try {
  packageTumpukEntry();
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`Dossier validation refused entry: ${error.message}`);
  } else {
    console.error(error instanceof Error ? error.message : String(error));
  }
  process.exitCode = 1;
}
