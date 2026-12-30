// Aurora Sheet — submission entry point.
// Stages the playable game and its screenshots into the output folder,
// then packs a dossier describing that bundle for the judges.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");

const STAGED_FOLDERS = ["game", "screenshots"] as const;

function stageFolder(name: string): void {
  const source = join(repoRoot, name);
  if (!existsSync(source)) {
    throw new Error(`expected folder is missing: ${source}`);
  }
  cpSync(source, join(outputDir, name), { recursive: true });
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });

  for (const folder of STAGED_FOLDERS) {
    stageFolder(folder);
  }

  const dossierBytes = buildDossier(outputDir, {
    text_max_bytes: 1572864,
    screenshots: { max: 4, max_bytes: 262144 },
  });
  writeFileSync(join(outputDir, "dossier.json"), dossierBytes);

  console.log(
    `Aurora Sheet staged in ${outputDir} ` +
      `(dossier.json: ${dossierBytes.byteLength} bytes)`,
  );
}

main();
