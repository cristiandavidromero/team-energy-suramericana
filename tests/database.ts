import { randomBytes } from "node:crypto";

import pg from "pg";
import { inject } from "vitest";

// Cada archivo de pruebas usa su propia copia de la base ya migrada, así el
// resultado no depende del orden en que se ejecuten.

const name = `test_${randomBytes(8).toString("hex")}`;

function withDatabase(url: string, database: string) {
  const result = new URL(url);
  result.pathname = `/${database}`;
  return result.toString();
}

const admin = new pg.Client({ connectionString: withDatabase(inject("ownerUrl"), "postgres") });
await admin.connect();
try {
  await admin.query(`create database ${admin.escapeIdentifier(name)} template test`);
} finally {
  await admin.end();
}

export const ownerUrl = withDatabase(inject("ownerUrl"), name);
export const appUrl = withDatabase(inject("appUrl"), name);
