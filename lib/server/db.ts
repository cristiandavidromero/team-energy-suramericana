import "server-only";

import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";

import * as schema from "@/db/schema";

export type Database = NodePgDatabase<typeof schema>;
/** Conexión o transacción en curso. */
export type Executor = Database | Parameters<Parameters<Database["transaction"]>[0]>[0];

// Se guarda en globalThis para no abrir más conexiones con cada recarga en desarrollo.
const store = globalThis as typeof globalThis & { teamEnergyDb?: { pool: pg.Pool; db: Database } };

/** Sin estas variables, el sitio público funciona igual y `/admin` no está disponible. */
export function isPlatformConfigured() {
  return Boolean(
    process.env.DATABASE_URL && process.env.BETTER_AUTH_SECRET && process.env.BETTER_AUTH_URL,
  );
}

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

/** Conexión con el usuario limitado de la aplicación. Se abre la primera vez que se usa. */
export function getDb(): Database {
  if (!store.teamEnergyDb) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("Falta DATABASE_URL");

    const pool = new pg.Pool({ connectionString, max: 5, connectionTimeoutMillis: 8_000 });
    // Sin este aviso, una conexión inactiva que se corta detiene el servidor.
    pool.on("error", (error) => console.error("[db] Se cerró una conexión inactiva:", error.message));
    attachDatabasePool(pool);
    store.teamEnergyDb = { pool, db: drizzle({ client: pool, schema }) };
  }
  return store.teamEnergyDb.db;
}

/** Para las pruebas y los comandos que deben terminar. */
export async function closeDb() {
  const current = store.teamEnergyDb;
  store.teamEnergyDb = undefined;
  await current?.pool.end();
}
