import "server-only";

import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import type { DemoDatabase } from "./schema";
import { SEED_VERSION, buildSeed } from "./seed";

/**
 * Armazenamento do modo demonstração (D-12): um arquivo JSON em .demo-data/, fora do Git.
 * NÃO é banco de dados: sem concorrência entre processos, sem RLS, sem backup.
 * Serve para a demonstração local lembrar o que foi alterado. `npm run demo:reset` volta ao início.
 *
 * Uma escrita é síncrona do começo ao fim (ler, aplicar, gravar), então dentro de um processo Node
 * ela se comporta como uma transação: mudança, auditoria e evento entram juntos ou nada entra.
 */
type SavedFile = { seedVersion: number; savedAt: string; db: DemoDatabase };

function dataDir(): string {
  // turbopackIgnore: o caminho é de dados locais, não de código; evita rastrear o projeto inteiro no build.
  return resolve(/* turbopackIgnore: true */ process.env.DEMO_DATA_DIR ?? join(/* turbopackIgnore: true */ process.cwd(), ".demo-data"));
}
function dataFile(): string {
  return join(dataDir(), "db.json");
}

let cache: { mtimeMs: number | null; db: DemoDatabase } | null = null;

function load(): DemoDatabase {
  const file = dataFile();
  const mtimeMs = existsSync(file) ? statSync(file).mtimeMs : null;
  if (cache && cache.mtimeMs === mtimeMs) return cache.db;

  let db: DemoDatabase | null = null;
  if (mtimeMs !== null) {
    try {
      const saved = JSON.parse(readFileSync(file, "utf8")) as SavedFile;
      if (saved.seedVersion === SEED_VERSION) db = saved.db;
    } catch {
      db = null; // arquivo corrompido: volta aos dados iniciais
    }
  }
  cache = { mtimeMs, db: db ?? buildSeed() };
  return cache.db;
}

/** Leitura. O objeto devolvido é compartilhado: não altere, use writeDemoDb. */
export function readDemoDb(): Readonly<DemoDatabase> {
  return load();
}

/** Escrita atômica: aplica a função numa cópia e só grava se ela terminar sem erro. */
export function writeDemoDb<T>(apply: (db: DemoDatabase) => T): T {
  const draft = structuredClone(load());
  const result = apply(draft);
  const dir = dataDir();
  mkdirSync(dir, { recursive: true });
  const saved: SavedFile = { seedVersion: SEED_VERSION, savedAt: new Date().toISOString(), db: draft };
  const tmp = join(dir, `db.${process.pid}.tmp`);
  writeFileSync(tmp, JSON.stringify(saved));
  renameSync(tmp, dataFile());
  cache = { mtimeMs: statSync(dataFile()).mtimeMs, db: draft };
  return result;
}

/** Volta aos dados fictícios iniciais, como `npm run demo:reset`. */
export function resetDemoDb(): void {
  rmSync(dataDir(), { recursive: true, force: true });
  cache = null;
}

/** Informação para a tela "Dados de demonstração". */
export function demoStoreInfo(): { path: string; savedAt: string | null } {
  const file = dataFile();
  if (!existsSync(file)) return { path: file, savedAt: null };
  try {
    return { path: file, savedAt: (JSON.parse(readFileSync(file, "utf8")) as SavedFile).savedAt };
  } catch {
    return { path: file, savedAt: null };
  }
}
