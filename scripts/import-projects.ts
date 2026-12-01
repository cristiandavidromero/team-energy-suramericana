// Pasa los proyectos del sitio al CMS: npm run cms:importar
// Todo o nada. Se puede repetir: no duplica ni cambia los proyectos que ya existen.

import { loadEnvConfig } from "@next/env";

import { closeDb } from "../lib/server/db";
import { importProjects } from "../lib/server/import-projects";

async function main() {
  loadEnvConfig(process.cwd(), true, { info: () => {}, error: console.error });
  if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL. Vea docs/base-de-datos.md.");

  // Solo el servidor y la base: nunca la dirección completa, que tiene la contraseña.
  const { hostname, pathname } = new URL(process.env.DATABASE_URL);
  console.log(`Importando a ${hostname}${pathname}…`);
  const result = await importProjects();
  console.log(`Fotos y videos agregados: ${result.media}`);
  console.log(`Proyectos importados: ${result.imported.length}`);
  if (result.skipped.length > 0) {
    console.log(`Ya existían y no se cambiaron: ${result.skipped.join(", ")}`);
  }
  if (process.env.CMS_PROJECTS !== "1") {
    console.log("El sitio todavía usa los archivos. Para usar el CMS, agregue CMS_PROJECTS=1 y reinicie el sitio.");
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(closeDb);
