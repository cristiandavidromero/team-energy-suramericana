import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

/** Nombre fijo: las migraciones le dan permisos a este usuario. */
export const APP_ROLE = "team_energy_app";

type MigrateOptions = {
  /** Conexión directa del dueño de la base (sin "-pooler" en Neon). */
  ownerUrl: string;
  /** Contraseña del usuario limitado que usa la aplicación. */
  appPassword: string;
};

/** Crea el usuario de la aplicación si no existe y aplica las migraciones pendientes. */
export async function migrateDatabase({ ownerUrl, appPassword }: MigrateOptions) {
  const client = new pg.Client({ connectionString: ownerUrl });
  await client.connect();
  try {
    const { rowCount } = await client.query("select 1 from pg_roles where rolname = $1", [APP_ROLE]);
    const action = rowCount ? "alter" : "create";
    // CREATE ROLE no acepta parámetros: los valores se escapan con las funciones de `pg`.
    await client.query(
      `${action} role ${client.escapeIdentifier(APP_ROLE)} login password ${client.escapeLiteral(appPassword)}`,
    );
    await migrate(drizzle({ client }), { migrationsFolder: "drizzle" });
  } finally {
    await client.end();
  }
}
