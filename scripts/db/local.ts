// PostgreSQL local para desarrollo: npm run db:local (déjelo abierto; Ctrl+C lo apaga).
// Solo para datos ficticios. Los datos quedan en .local/postgres y las claves,
// creadas al azar, en .env.development.local. Git ignora las dos rutas.

import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

import EmbeddedPostgres from "embedded-postgres";

import { APP_ROLE, migrateDatabase } from "./migrate-database";

const ENV_FILE = ".env.development.local";
const DATA_DIR = path.resolve(".local/postgres");
const PORT = 54329;
const DATABASE = "team_energy";
const OWNER = "team_energy_owner";

const secret = () => randomBytes(32).toString("base64url");

function readEnv(): Record<string, string> {
  if (!existsSync(ENV_FILE)) return {};
  return Object.fromEntries(
    readFileSync(ENV_FILE, "utf8")
      .split(/\r?\n/)
      .flatMap((line) => {
        const match = /^([A-Z_]+)="?(.*?)"?$/.exec(line);
        return match ? [[match[1], match[2]]] : [];
      }),
  );
}

/** Agrega solo las variables que faltan; nunca cambia las existentes. */
function ensureEnv() {
  const current = readEnv();
  const url = (user: string, password: string) =>
    `postgresql://${user}:${password}@127.0.0.1:${PORT}/${DATABASE}`;
  const defaults = {
    DATABASE_MIGRATION_URL: url(OWNER, secret()),
    DATABASE_URL: url(APP_ROLE, secret()),
    BETTER_AUTH_SECRET: secret(),
    BETTER_AUTH_URL: "http://localhost:3000",
  };
  const missing = Object.entries(defaults).filter(([key]) => !current[key]);
  if (missing.length > 0) {
    const needsBreak = existsSync(ENV_FILE) && !readFileSync(ENV_FILE, "utf8").endsWith("\n");
    appendFileSync(ENV_FILE, (needsBreak ? "\n" : "") + missing.map(([k, v]) => `${k}="${v}"\n`).join(""));
  }
  return { ...defaults, ...current };
}

async function main() {
  const env = ensureEnv();
  const owner = new URL(env.DATABASE_MIGRATION_URL);
  const app = new URL(env.DATABASE_URL);
  for (const url of [owner, app]) {
    if (url.hostname !== "127.0.0.1" || url.port !== String(PORT)) {
      throw new Error(`${ENV_FILE} no usa la base local. Este comando no toca otras bases.`);
    }
  }

  mkdirSync(path.dirname(DATA_DIR), { recursive: true });
  const isNew = !existsSync(path.join(DATA_DIR, "PG_VERSION"));
  const postgres = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: OWNER,
    password: owner.password,
    port: PORT,
    persistent: true,
    authMethod: "scram-sha-256",
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    // Solo acepta conexiones de este computador.
    postgresFlags: ["-c", "listen_addresses=127.0.0.1"],
    onLog: () => {},
    onError: (message) => {
      if (message) console.error(message);
    },
  });

  if (isNew) await postgres.initialise();
  await postgres.start();
  try {
    if (isNew) await postgres.createDatabase(DATABASE);
    await migrateDatabase({ ownerUrl: env.DATABASE_MIGRATION_URL, appPassword: app.password });
  } catch (error) {
    await postgres.stop();
    throw error;
  }

  console.log(`Base local lista en 127.0.0.1:${PORT}. Déjela abierta mientras trabaja (Ctrl+C para apagarla).`);

  const stop = () => {
    void postgres.stop().finally(() => process.exit(0));
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
