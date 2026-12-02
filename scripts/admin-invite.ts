// Invita al primer administrador: npm run admin:invitar -- correo "Nombre"
// Solo funciona si todavía no hay ninguno. No pide ni muestra contraseñas.

import { loadEnvConfig } from "@next/env";

import { closeDb } from "../lib/server/db";
import { inviteFirstAdmin } from "../lib/server/invitations";

async function main() {
  loadEnvConfig(process.cwd(), true, { info: () => {}, error: console.error });

  const [email, ...name] = process.argv.slice(2);
  if (!email || name.length === 0) {
    throw new Error('Escriba el correo y el nombre: npm run admin:invitar -- correo@ejemplo.com "Nombre Apellido"');
  }

  const link = await inviteFirstAdmin({ email, name: name.join(" ") });
  console.log("Abra este enlace para crear la cuenta. Vence en 72 horas y sirve una sola vez. No lo comparta:\n");
  console.log(link);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(closeDb);
