// Limpieza de datos vencidos: npm run db:limpiar
// En producción la hace Vercel cada día (vercel.json). Usa las variables de .env.development.local.

import { loadEnvConfig } from "@next/env";

import { closeDb } from "../../lib/server/db";
import { cleanupExpired } from "../../lib/server/maintenance";

async function main() {
  loadEnvConfig(process.cwd(), true, { info: () => {}, error: console.error });
  const result = await cleanupExpired();
  console.log("Limpieza terminada:", result);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(closeDb);
