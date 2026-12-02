// Aplica las migraciones: npm run db:migrate
// Usa .env.development.local o las variables que ya estén definidas.

import { loadEnvConfig } from "@next/env";

import { APP_ROLE, migrateDatabase } from "./migrate-database";

async function main() {
  loadEnvConfig(process.cwd(), true, { info: () => {}, error: console.error });

  const ownerUrl = process.env.DATABASE_MIGRATION_URL;
  const appUrl = process.env.DATABASE_URL;
  if (!ownerUrl || !appUrl) {
    throw new Error("Faltan DATABASE_MIGRATION_URL y DATABASE_URL. Vea docs/base-de-datos.md.");
  }

  const app = new URL(appUrl);
  const owner = new URL(ownerUrl);
  if (decodeURIComponent(app.username) !== APP_ROLE || !app.password) {
    throw new Error(`DATABASE_URL debe usar el usuario ${APP_ROLE} y una contraseña propia.`);
  }
  if (owner.hostname.includes("-pooler")) {
    throw new Error('DATABASE_MIGRATION_URL debe ser la conexión directa, sin "-pooler".');
  }
  if (owner.pathname !== app.pathname) {
    throw new Error("DATABASE_MIGRATION_URL y DATABASE_URL apuntan a bases distintas.");
  }

  // Solo el servidor y la base: nunca la dirección completa, que tiene la contraseña.
  console.log(`Migrando ${owner.hostname}${owner.pathname}…`);
  await migrateDatabase({ ownerUrl, appPassword: decodeURIComponent(app.password) });
  console.log("Listo: la base está al día.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
