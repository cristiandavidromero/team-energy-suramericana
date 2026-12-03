import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { auditEvent, projectFile, projectRecord } from "@/db/schema";
import { fileKind } from "@/lib/portal/file-kinds";
import type { Actor } from "@/lib/server/access";
import { getClientProject } from "@/lib/server/client-portal";
import { closeDb, getDb } from "@/lib/server/db";
import { createRecord, deleteRecord, setRecordVisible } from "@/lib/server/managed-projects";
import { detectOffice } from "@/lib/server/office-files";
import { addMember, createClientProject, createOrganization, setProjectManager } from "@/lib/server/organizations";
import { setFileVisible, uploadProjectFile } from "@/lib/server/project-files";

import { Browser, clearLimits, createUser, signedIn } from "./helpers";

const folder = mkdtempSync(path.join(os.tmpdir(), "team-energy-documentos-"));
process.env.LOCAL_PRIVATE_DIR = folder;
const code = (value: string) => expect.objectContaining({ code: value });

/** ZIP mínimo (sin comprimir) con un [Content_Types].xml, como un documento de Office. */
function officeZip(types: string) {
  const name = Buffer.from("[Content_Types].xml");
  const body = Buffer.from(types);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt32LE(body.length, 18);
  local.writeUInt32LE(body.length, 22);
  local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt32LE(body.length, 20);
  central.writeUInt32LE(body.length, 24);
  central.writeUInt16LE(name.length, 28);
  const centralOffset = local.length + name.length + body.length;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length + name.length, 12);
  end.writeUInt32LE(centralOffset, 16);
  return Buffer.concat([local, name, body, central, name, end]);
}

const types = (main: string) =>
  `<?xml version="1.0"?><Types><Override PartName="/x" ContentType="application/vnd.openxmlformats-officedocument.${main}"/></Types>`;
const docx = officeZip(types("wordprocessingml.document.main+xml"));

let admin: Actor;
let manager: Actor;
beforeAll(async () => {
  await clearLimits();
  admin = (await signedIn(["administrador"])).actor;
  manager = (await signedIn(["gestor_proyectos"])).actor;
});
beforeEach(clearLimits);
afterAll(async () => {
  await closeDb();
  rmSync(folder, { recursive: true, force: true });
});

describe("archivos de Office", () => {
  it("reconoce Word, Excel y PowerPoint por su contenido y rechaza los que tienen macros", () => {
    expect(detectOffice(docx)).toBe("word");
    expect(detectOffice(officeZip(types("spreadsheetml.sheet.main+xml")))).toBe("excel");
    expect(detectOffice(officeZip(types("presentationml.presentation.main+xml")))).toBe("powerpoint");
    expect(detectOffice(officeZip(`<Types><Default ContentType="application/vnd.ms-word.document.macroEnabled.main+xml"/></Types>`))).toBe("macros");
    expect(detectOffice(Buffer.from("PK no es un zip"))).toBeUndefined();
    expect(fileKind("application/vnd.openxmlformats-officedocument.wordprocessingml.document")).toBe("word");
  });
});

describe("documentos de los proyectos de clientes", () => {
  it("el cliente los ve siempre, apenas el archivo pasa la revisión, y no se pueden ocultar", async () => {
    const { id: organizationId } = await createOrganization(admin, `Documentos ${crypto.randomUUID().slice(0, 6)}`);
    const { id: projectId } = await createClientProject(admin, organizationId, "Proyecto con documentos");
    await setProjectManager(admin, projectId, manager.userId, true);
    const person = await createUser([]);
    await addMember(admin, organizationId, { email: person.email, name: "Cliente" });
    const browser = new Browser();
    await browser.send("/sign-in/email", { email: person.email, password: person.password });
    const client = await browser.requireActor();

    const { id: recordId } = await createRecord(manager, projectId, "documento", {
      data: { nombre: "Memoria de cálculo", descripcion: "" },
      stageId: "",
    });
    const { id: fileId } = await uploadProjectFile(manager, projectId, recordId, { name: "memoria.docx", bytes: docx });

    const view = await getClientProject(client, projectId);
    const document = view.records.find((record) => record.id === recordId);
    expect(document?.files.map((file) => file.id)).toEqual([fileId]);

    await expect(setRecordVisible(manager, projectId, recordId, false)).rejects.toEqual(code("conflicto"));
    await expect(setFileVisible(manager, projectId, fileId, false)).rejects.toEqual(code("conflicto"));
    await expect(
      uploadProjectFile(manager, projectId, recordId, {
        name: "macros.docm",
        bytes: officeZip(`<Types><Default ContentType="application/vnd.ms-word.document.macroEnabled.main+xml"/></Types>`),
      }),
    ).rejects.toEqual(code("datos_invalidos"));
  });
});

describe("eliminar registros", () => {
  it("borra el registro con sus archivos, solo en su proyecto, y queda en la auditoría", async () => {
    const { id: organizationId } = await createOrganization(admin, `Eliminar ${crypto.randomUUID().slice(0, 6)}`);
    const { id: projectId } = await createClientProject(admin, organizationId, "Proyecto para eliminar");
    const { id: otherId } = await createClientProject(admin, organizationId, "Otro proyecto");
    await setProjectManager(admin, projectId, manager.userId, true);

    const { id: recordId } = await createRecord(manager, projectId, "documento", {
      data: { nombre: "Plano viejo", descripcion: "" },
      stageId: "",
    });
    await uploadProjectFile(manager, projectId, recordId, { name: "plano.docx", bytes: docx });
    await uploadProjectFile(manager, projectId, recordId, { name: "plano-2.docx", bytes: docx });
    const { id: keptId } = await createRecord(manager, projectId, "equipo", {
      data: { tipo: "Inversor", marca: "Ficticia", modelo: "X", cantidad: 1, seriales: "" },
      stageId: "",
    });

    // Con el identificador de otro proyecto, no lo encuentra.
    await expect(deleteRecord(manager, otherId, recordId)).rejects.toThrow();
    await deleteRecord(manager, projectId, recordId);

    expect(await getDb().select().from(projectRecord).where(eq(projectRecord.id, recordId))).toEqual([]);
    expect(await getDb().select().from(projectFile).where(eq(projectFile.recordId, recordId))).toEqual([]);
    expect(await getDb().select().from(projectRecord).where(eq(projectRecord.id, keptId))).toHaveLength(1);
    await expect(deleteRecord(manager, projectId, recordId)).rejects.toEqual(code("no_encontrado"));

    const events = await getDb().select().from(auditEvent).where(eq(auditEvent.entityId, projectId));
    expect(events.find((event) => event.action === "proyecto_privado.registro_eliminado")?.details).toMatchObject({
      registro: recordId,
      tipo: "documento",
      archivos: 2,
    });
    expect(JSON.stringify(events)).not.toMatch(/Plano viejo/);
  });
});
