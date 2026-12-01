import "server-only";

import { sql } from "drizzle-orm";

import type { Executor } from "./db";

/** Número fijo que identifica este bloqueo en PostgreSQL. */
const USER_MANAGEMENT_LOCK = 730_001;

/**
 * Los cambios de usuarios, roles e invitaciones pasan de uno en uno. Así, dos
 * administradores no pueden quitarse el acceso al mismo tiempo. Va **antes** de
 * `authorize`, para comprobar el permiso con los datos más recientes. Se libera
 * al terminar la transacción y funciona con el pooler de Neon.
 */
export async function lockUserManagement(tx: Executor) {
  await tx.execute(sql`select pg_advisory_xact_lock(${USER_MANAGEMENT_LOCK})`);
}
