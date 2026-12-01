// main.ts — entrypoint penyerahan bounty best-arcade-game.
// Menyalin game/ dan screenshots/ dari repo ke direktori output lalu
// menulis /output/dossier.json dengan buildDossier dari kit.
// Dijalankan dua kali oleh grader; kedua run harus menulis byte yang sama.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(src, dest) {
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true, dereference: false });
}

// Bersihkan hanya isi yang dikenal di dalam outDir; jangan hapus outDir
// itu sendiri karena di grader ia bisa berupa mount point.
const KNOWN_ENTRIES = new Set(['game', 'screenshots', 'dossier.json']);
if (existsSync(outDir)) {
  for (const name of readdirSync(outDir)) {
    if (KNOWN_ENTRIES.has(name)) rmSync(join(outDir, name), { recursive: true, force: true });
  }
}
mkdirSync(outDir, { recursive: true });
copyTree(join(repoRoot, 'game'), join(outDir, 'game'));
copyTree(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));

const dossier = buildDossier(outDir, caps);
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`dossier written: ${dossier.length} bytes -> ${join(outDir, 'dossier.json')}`);
