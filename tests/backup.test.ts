import { randomBytes } from "node:crypto";

import pg from "pg";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

import { fieldTypes } from "@/lib/cms/definitions";
import { emptyValues } from "@/lib/cms/fields";
import { createBackup, restoreBackup } from "@/lib/server/backup";
import { createEntry } from "@/lib/server/content";
import { addPaymentEntry, reversePaymentEntry } from "@/lib/server/payments";
import { createClientProject, createOrganization } from "@/lib/server/organizations";
import { closeDb } from "@/lib/server/db";

import { ownerUrl } from "./database";
import { signedIn } from "./helpers";

const key = randomBytes(32);
const target = `restaurada_${randomBytes(6).toString("hex")}`;

function withDatabase(url: string, database: string) {
  const result = new URL(url);
  result.pathname = `/${database}`;
  return result.toString();
}

async function asOwner(database: string, run: (client: pg.Client) => Promise<void>) {
  const client = new pg.Client({ connectionString: withDatabase(inject("ownerUrl"), database) });
  await client.connect();
  try {
    await run(client);
  } finally {
    await client.end();
  }
}

beforeAll(async () => {
  // Datos ficticios con tablas relacionadas, contadores automáticos y una fila que apunta a otra de su tabla.
  const admin = (await signedIn(["administrador"])).actor;
  const finance = (await signedIn(["finanzas"])).actor;
  const { id: organizationId } = await createOrganization(admin, "Empresa de la copia");
  const { id: projectId } = await createClientProject(admin, organizationId, "Proyecto de la copia");
  const { id } = await addPaymentEntry(finance, projectId, {
    kind: "pago",
    amount: 1_000_000,
    occurredOn: "2026-01-01",
    concept: "Pago ficticio",
    reference: "",
  });
  await reversePaymentEntry(finance, projectId, id);
  // Un contenido y su revisión se apuntan entre sí: la restauración debe romper ese ciclo.
  const editor = (await signedIn(["editor"])).actor;
  await createEntry(editor, "noticia", emptyValues(fieldTypes.noticia.fields));
  // La base de destino: vacía y con las mismas migraciones (la plantilla de las pruebas).
  await asOwner("postgres", (client) => client.query(`create database ${target} template test`).then(() => {}));
});

afterAll(async () => {
  await closeDb();
  await asOwner("postgres", (client) => client.query(`drop database if exists ${target}`).then(() => {}));
});

describe("copia y restauración", () => {
  it("restaura todo en una base vacía, y los contadores siguen funcionando", async () => {
    const { file, counts } = await createBackup(ownerUrl, key);
    expect(counts.audit_event).toBeGreaterThan(0);
    expect(counts.payment_entry).toBe(2);
    expect(file.subarray(0, 8).toString()).toBe("TECOPIA1");
    expect(file.toString("latin1")).not.toContain("Pago ficticio");

    const restored = await restoreBackup(withDatabase(inject("ownerUrl"), target), file, key);
    expect(restored).toEqual(counts);

    await asOwner(target, async (client) => {
      for (const [table, count] of Object.entries(counts)) {
        const { rows } = await client.query(`select count(*)::int as n from "${table}"`);
        expect(rows[0].n, table).toBe(count);
      }
      const { rows } = await client.query("select reverses_id from payment_entry where reverses_id is not null");
      expect(rows).toHaveLength(1);
      const { rows: entries } = await client.query("select draft_revision_id from content_entry");
      expect(entries).toHaveLength(1);
      expect(entries[0].draft_revision_id).not.toBeNull();
      // Una fila nueva recibe un número que no choca con los restaurados.
      await client.query("insert into audit_event (action, entity_type, entity_id) values ('prueba', 'prueba', 'x')");
    });
  });

  it("no restaura con otra clave, con el archivo alterado ni sobre una base con datos", async () => {
    const { file } = await createBackup(ownerUrl, key);
    await expect(restoreBackup(ownerUrl, file, randomBytes(32))).rejects.toThrow(/clave no coincide/);
    const altered = Buffer.from(file);
    altered[altered.length - 1] ^= 1;
    await expect(restoreBackup(ownerUrl, altered, key)).rejects.toThrow(/clave no coincide/);
    await expect(restoreBackup(ownerUrl, file, key)).rejects.toThrow(/no está vacía/);
  });
});
