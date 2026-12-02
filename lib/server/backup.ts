import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";

import pg from "pg";

// Copia externa de la base: todas las tablas en JSON, comprimidas y cifradas
// con AES-256-GCM. Complementa el historial de Neon; los archivos de Vercel Blob
// tienen su propia copia (files-backup.ts). Sin la clave, la copia no sirve:
// guárdela aparte (por ejemplo, en el gestor de contraseñas de la empresa).

const MAGIC = Buffer.from("TECOPIA1");
const FORMAT = 1;

type Payload = {
  format: number;
  createdAt: string;
  /** Cantidad de migraciones aplicadas: la base de destino debe tener las mismas. */
  migrations: number;
  tables: Record<string, unknown[]>;
};

/** BACKUP_KEY: 32 bytes en base64. */
export function backupKey(value = process.env.BACKUP_KEY) {
  const key = Buffer.from(value ?? "", "base64");
  if (key.length !== 32) throw new Error("BACKUP_KEY debe tener 32 bytes en base64.");
  return key;
}

export async function withClient<T>(connectionString: string, run: (client: pg.Client) => Promise<T>) {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    return await run(client);
  } finally {
    await client.end();
  }
}

const quote = (name: string) => `"${name.replace(/"/g, '""')}"`;

async function publicTables(client: pg.Client) {
  const { rows } = await client.query<{ name: string }>(
    "select table_name as name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by 1",
  );
  return rows.map((row) => row.name);
}

async function migrationCount(client: pg.Client) {
  const { rows } = await client.query<{ count: number }>("select count(*)::int as count from drizzle.__drizzle_migrations");
  return rows[0].count;
}

export function encrypt(data: Buffer, key: Buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(data), cipher.final()]);
  return Buffer.concat([MAGIC, iv, cipher.getAuthTag(), body]);
}

export function decrypt(file: Buffer, key: Buffer) {
  if (!file.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error("No es una copia de Team Energy.");
  const iv = file.subarray(8, 20);
  const tag = file.subarray(20, 36);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  try {
    return Buffer.concat([decipher.update(file.subarray(36)), decipher.final()]);
  } catch {
    throw new Error("La clave no coincide o el archivo está dañado.");
  }
}

/** Crea la copia cifrada. Usa la conexión del dueño de la base. */
export async function createBackup(ownerUrl: string, key = backupKey()) {
  return withClient(ownerUrl, async (client) => {
    // Una foto coherente de todas las tablas.
    await client.query("begin isolation level repeatable read read only");
    try {
      const tables: Record<string, unknown[]> = {};
      for (const table of await publicTables(client)) {
        const { rows } = await client.query<{ data: unknown[] }>(
          `select coalesce(json_agg(t), '[]'::json) as data from ${quote(table)} t`,
        );
        tables[table] = rows[0].data;
      }
      const payload: Payload = { format: FORMAT, createdAt: new Date().toISOString(), migrations: await migrationCount(client), tables };
      const counts = Object.fromEntries(Object.entries(tables).map(([name, rows]) => [name, rows.length]));
      return { file: encrypt(gzipSync(Buffer.from(JSON.stringify(payload))), key), counts };
    } finally {
      await client.query("rollback");
    }
  });
}

/**
 * Tablas en un orden en que cada una llega después de las que referencia. Un
 * ciclo (por ejemplo, un contenido y su revisión publicada) se rompe con las
 * columnas que pueden quedar vacías: se insertan sin ellas y se completan al final.
 */
async function insertionOrder(client: pg.Client, tables: string[]) {
  const { rows } = await client.query<{ child: string; parent: string; nullable: string[] }>(
    `select c.conrelid::regclass::text as child, c.confrelid::regclass::text as parent,
       array(select a.attname from pg_attribute a
             where a.attrelid = c.conrelid and a.attnum = any(c.conkey) and not a.attnotnull)::text[] as nullable
     from pg_constraint c where c.contype = 'f' and c.connamespace = 'public'::regnamespace`,
  );
  const clean = (name: string) => name.replace(/^public\./, "").replace(/"/g, "");
  const edges = rows
    .map((row) => ({ child: clean(row.child), parent: clean(row.parent), nullable: row.nullable }))
    .filter((edge) => edge.child !== edge.parent);
  const deferred = new Map<string, Set<string>>();
  const dropped = new Set<(typeof edges)[number]>();
  const parentsOf = (table: string) =>
    edges.filter((edge) => edge.child === table && !dropped.has(edge)).map((edge) => edge.parent);

  const ordered: string[] = [];
  const pending = new Set(tables);
  while (pending.size) {
    const ready = [...pending].filter((table) => parentsOf(table).every((parent) => !pending.has(parent)));
    if (ready.length === 0) {
      // Se rompe un ciclo: una referencia entre tablas pendientes cuyas columnas pueden quedar vacías.
      const breakable = edges.find(
        (edge) => !dropped.has(edge) && pending.has(edge.child) && pending.has(edge.parent) && edge.nullable.length > 0,
      );
      if (!breakable) throw new Error(`Las tablas tienen referencias circulares: ${[...pending].join(", ")}`);
      dropped.add(breakable);
      const columns = deferred.get(breakable.child) ?? new Set<string>();
      for (const column of breakable.nullable) columns.add(column);
      deferred.set(breakable.child, columns);
      continue;
    }
    for (const table of ready.sort()) {
      ordered.push(table);
      pending.delete(table);
    }
  }
  return { ordered, deferred };
}

/** Columnas de una tabla que apuntan a su propio `id` (por ejemplo, un duplicado o una anulación). */
async function selfReferences(client: pg.Client, table: string) {
  const { rows } = await client.query<{ column: string }>(
    `select a.attname as column from pg_constraint c
     join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
     where c.contype = 'f' and c.conrelid = $1::regclass and c.confrelid = c.conrelid and a.attname <> 'project_id'`,
    [quote(table)],
  );
  return rows.map((row) => row.column);
}

/**
 * Restaura una copia en una base vacía que ya tiene las mismas migraciones.
 * Nunca escribe sobre una base con datos.
 */
export async function restoreBackup(ownerUrl: string, file: Buffer, key = backupKey()) {
  const payload = JSON.parse(gunzipSync(decrypt(file, key)).toString()) as Payload;
  if (payload.format !== FORMAT) throw new Error("Formato de copia desconocido.");

  return withClient(ownerUrl, async (client) => {
    const tables = await publicTables(client);
    if ((await migrationCount(client)) !== payload.migrations) {
      throw new Error("La base de destino no tiene las mismas migraciones que la copia. Aplique primero npm run db:migrate.");
    }
    const missing = Object.keys(payload.tables).filter((table) => !tables.includes(table));
    if (missing.length) throw new Error(`La base de destino no tiene estas tablas: ${missing.join(", ")}.`);
    for (const table of tables) {
      const { rows } = await client.query<{ any: boolean }>(`select exists (select 1 from ${quote(table)}) as any`);
      if (rows[0].any) throw new Error(`La base de destino no está vacía (${table}). La restauración no escribe sobre datos.`);
    }

    await client.query("begin");
    try {
      const { ordered, deferred } = await insertionOrder(client, tables);
      for (const table of ordered) {
        const later = [...(deferred.get(table) ?? [])];
        // Las columnas que cierran un ciclo se completan cuando ya existen sus destinos.
        let rows = ((payload.tables[table] ?? []) as Record<string, unknown>[]).map((row) =>
          later.length ? { ...row, ...Object.fromEntries(later.map((column) => [column, null])) } : row,
        );
        const selfColumns = await selfReferences(client, table);
        const inserted = new Set<unknown>();
        // Primero las filas que no apuntan a otras de la misma tabla, después las demás.
        while (rows.length) {
          const ready = rows.filter((row) => selfColumns.every((column) => row[column] == null || inserted.has(row[column])));
          if (ready.length === 0) throw new Error(`Referencias rotas en ${table}.`);
          for (let start = 0; start < ready.length; start += 500) {
            await client.query(
              `insert into ${quote(table)} overriding system value select * from json_populate_recordset(null::${quote(table)}, $1::json)`,
              [JSON.stringify(ready.slice(start, start + 500))],
            );
          }
          for (const row of ready) inserted.add(row.id);
          rows = rows.filter((row) => !ready.includes(row));
        }
      }
      for (const [table, columns] of deferred) {
        const list = [...columns];
        const rows = ((payload.tables[table] ?? []) as Record<string, unknown>[]).filter((row) => list.some((column) => row[column] != null));
        for (let start = 0; start < rows.length; start += 500) {
          await client.query(
            `update ${quote(table)} t set ${list.map((column) => `${quote(column)} = s.${quote(column)}`).join(", ")}
             from json_populate_recordset(null::${quote(table)}, $1::json) s where t.id = s.id`,
            [JSON.stringify(rows.slice(start, start + 500))],
          );
        }
      }
      // Los contadores automáticos siguen después del último valor restaurado.
      const { rows: identities } = await client.query<{ table: string; column: string }>(
        `select table_name as table, column_name as column from information_schema.columns
         where table_schema = 'public' and is_identity = 'YES'`,
      );
      for (const { table, column } of identities) {
        await client.query(
          `select setval(pg_get_serial_sequence($1, $2), coalesce((select max(${quote(column)}) from ${quote(table)}), 0) + 1, false)`,
          [quote(table), column],
        );
      }
      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
    return Object.fromEntries(Object.entries(payload.tables).map(([name, rows]) => [name, rows.length]));
  });
}
