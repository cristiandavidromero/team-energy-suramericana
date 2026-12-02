import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import os from "node:os";
import path from "node:path";

import EmbeddedPostgres from "embedded-postgres";
import type { TestProject } from "vitest/node";

import { APP_ROLE, migrateDatabase } from "../scripts/db/migrate-database";

declare module "vitest" {
  export interface ProvidedContext {
    ownerUrl: string;
    appUrl: string;
  }
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close(() => (address && typeof address === "object" ? resolve(address.port) : reject(new Error("Sin puerto"))));
    });
  });
}

/** Crea un PostgreSQL temporal, aplica las migraciones desde cero y lo borra al final. */
export default async function setup(project: TestProject) {
  const port = await freePort();
  const folder = mkdtempSync(path.join(os.tmpdir(), "team-energy-test-"));
  const ownerPassword = randomBytes(24).toString("hex");
  const appPassword = randomBytes(24).toString("hex");
  const postgres = new EmbeddedPostgres({
    databaseDir: path.join(folder, "data"),
    user: "owner_test",
    password: ownerPassword,
    port,
    persistent: true,
    authMethod: "scram-sha-256",
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    postgresFlags: ["-c", "listen_addresses=127.0.0.1"],
    onLog: () => {},
    onError: () => {},
  });

  await postgres.initialise();
  await postgres.start();
  await postgres.createDatabase("test");

  const url = (user: string, password: string) => `postgresql://${user}:${password}@127.0.0.1:${port}/test`;
  const ownerUrl = url("owner_test", ownerPassword);
  await migrateDatabase({ ownerUrl, appPassword });
  // Aplicarlas otra vez no debe cambiar nada ni fallar.
  await migrateDatabase({ ownerUrl, appPassword });

  project.provide("ownerUrl", ownerUrl);
  project.provide("appUrl", url(APP_ROLE, appPassword));

  return async () => {
    await postgres.stop();
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
}
