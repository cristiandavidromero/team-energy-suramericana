// Copia cifrada de la base: npm run db:copia
// Necesita DATABASE_MIGRATION_URL (dueño de la base) y BACKUP_KEY (32 bytes en base64).
// Guarda el archivo en .local/copias. Súbalo a un lugar externo y guarde la clave aparte.

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { loadEnvConfig } from "@next/env";

import { createBackup } from "../../lib/server/backup";

async function main() {
  loadEnvConfig(process.cwd(), true, { info: () => {}, error: console.error });
  const ownerUrl = process.env.DATABASE_MIGRATION_URL;
  if (!ownerUrl) throw new Error("Falta DATABASE_MIGRATION_URL. Vea docs/base-de-datos.md.");

  const { file, counts } = await createBackup(ownerUrl);
  const folder = path.join(process.cwd(), ".local", "copias");
  await mkdir(folder, { recursive: true });
  const name = path.join(folder, `copia-${new Date().toISOString().replace(/[:.]/g, "-")}.tecopia`);
  await writeFile(name, file, { mode: 0o600 });
  const rows = Object.values(counts).reduce((sum, count) => sum + count, 0);
  console.log(`Copia cifrada: ${path.relative(process.cwd(), name)} (${Object.keys(counts).length} tablas, ${rows} filas).`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
