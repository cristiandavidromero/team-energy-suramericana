// Pasa el contenido del sitio al CMS: npm run cms:importar
// Todo o nada. Se puede repetir: no duplica ni cambia el contenido que ya existe.

import { loadEnvConfig } from "@next/env";

import { closeDb } from "../lib/server/db";
import { importContent } from "../lib/server/import-content";

async function main() {
  loadEnvConfig(process.cwd(), true, { info: () => {}, error: console.error });
  if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL. Vea docs/base-de-datos.md.");

  // Solo el servidor y la base: nunca la dirección completa, que tiene la contraseña.
  const { hostname, pathname } = new URL(process.env.DATABASE_URL);
  console.log(`Importando a ${hostname}${pathname}…`);
  const result = await importContent();
  console.log(`Fotos, videos y logos agregados: ${result.media}`);
  console.log(`Contenidos importados: ${result.imported.length}`);
  if (result.skipped.length > 0) {
    console.log(`Ya existían y no se cambiaron: ${result.skipped.join(", ")}`);
  }
  if (process.env.CMS_CONTENT !== "1") {
    console.log("El sitio todavía usa los archivos. Para usar el CMS, agregue CMS_CONTENT=1 y reinicie el sitio.");
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(closeDb);
