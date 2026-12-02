// Restaura una copia: npm run db:restaurar -- .local/copias/archivo.tecopia
// Necesita RESTORE_DATABASE_URL (dueño de una base vacía, ya migrada) y BACKUP_KEY.
// Nunca escribe sobre una base con datos. Para un ensayo, use una base nueva o una rama de Neon vacía.

import { readFile } from "node:fs/promises";

import { loadEnvConfig } from "@next/env";

import { restoreBackup } from "../../lib/server/backup";

async function main() {
  loadEnvConfig(process.cwd(), true, { info: () => {}, error: console.error });
  const [file] = process.argv.slice(2);
  if (!file) throw new Error("Escriba el archivo: npm run db:restaurar -- .local/copias/archivo.tecopia");
  const target = process.env.RESTORE_DATABASE_URL;
  if (!target) throw new Error("Falta RESTORE_DATABASE_URL: la base vacía donde se restaura.");

  const counts = await restoreBackup(target, await readFile(file));
  const rows = Object.values(counts).reduce((sum, count) => sum + count, 0);
  // Solo el servidor y la base: nunca la dirección completa, que tiene la contraseña.
  const url = new URL(target);
  console.log(`Restauradas ${rows} filas de ${Object.keys(counts).length} tablas en ${url.hostname}${url.pathname}.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
