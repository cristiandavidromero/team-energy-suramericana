import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { projectFile } from "@/db/schema";
import type { Actor } from "@/lib/server/access";
import { closeDb, getDb } from "@/lib/server/db";
import { createRecord } from "@/lib/server/managed-projects";
import { createClientProject, createOrganization, setProjectManager } from "@/lib/server/organizations";
import { removeStaleQuarantine } from "@/lib/server/private-storage";
import {
  authorizeDirectUpload,
  openProjectFile,
  uploadProjectFile,
  uploadProjectFileFromQuarantine,
} from "@/lib/server/project-files";

import { clearLimits, signedIn } from "./helpers";

// Sustituto en memoria de Vercel Blob: comprueba cómo lo usa la plataforma, no el servicio real.
const store = vi.hoisted(() => new Map<string, { bytes: Buffer; uploadedAt: Date; access: string }>());
vi.mock("@vercel/blob", () => ({
  put: async (pathname: string, body: Buffer, options: { token?: string; access: string; allowOverwrite?: boolean }) => {
    if (!options.token) throw new Error("Falta la clave");
    if (store.has(pathname) && !options.allowOverwrite) throw new Error("Ya existe");
    store.set(pathname, { bytes: Buffer.from(body), uploadedAt: new Date(), access: options.access });
    return { pathname, url: `https://almacen.example/${pathname}` };
  },
  get: async (pathname: string, options: { token?: string; access: string }) => {
    if (!options.token) throw new Error("Falta la clave");
    const item = store.get(pathname);
    if (!item || item.access !== options.access) return null;
    return {
      statusCode: 200,
      stream: new Blob([new Uint8Array(item.bytes)]).stream(),
      headers: new Headers(),
      blob: { size: item.bytes.length, pathname },
    };
  },
  del: async (pathnames: string | string[]) => {
    for (const pathname of [pathnames].flat()) store.delete(pathname);
  },
  list: async ({ prefix }: { prefix: string }) => ({
    blobs: [...store.entries()]
      .filter(([pathname]) => pathname.startsWith(prefix))
      .map(([pathname, item]) => ({ pathname, uploadedAt: item.uploadedAt, size: item.bytes.length })),
    hasMore: false,
  }),
}));

const code = (value: string) => expect.objectContaining({ code: value });
const folder = mkdtempSync(path.join(os.tmpdir(), "team-energy-privado-"));
process.env.LOCAL_PRIVATE_DIR = folder;

let admin: Actor;
let manager: Actor;
let otherManager: Actor;

beforeAll(async () => {
  await clearLimits();
  admin = (await signedIn(["administrador"])).actor;
  manager = (await signedIn(["gestor_proyectos"])).actor;
  otherManager = (await signedIn(["gestor_proyectos"])).actor;
});
beforeEach(() => {
  process.env.PRIVATE_BLOB_READ_WRITE_TOKEN = "clave-ficticia";
});
afterAll(async () => {
  delete process.env.PRIVATE_BLOB_READ_WRITE_TOKEN;
  await closeDb();
  rmSync(folder, { recursive: true, force: true });
});

let counter = 0;

async function setup(kind: "documento" | "foto" = "documento") {
  counter += 1;
  const { id: organizationId } = await createOrganization(admin, `Empresa del almacén ${counter}`);
  const { id: projectId } = await createClientProject(admin, organizationId, `Proyecto ${counter}`);
  await setProjectManager(admin, projectId, manager.userId, true);
  const data =
    kind === "foto"
      ? { fecha: "2026-01-10", descripcion: "Foto ficticia" }
      : { nombre: "Plano ficticio", descripcion: "" };
  const { id: recordId } = await createRecord(manager, projectId, kind, { data, stageId: "" });
  return { projectId, recordId };
}

const pdf = (body = "") =>
  Buffer.from(`%PDF-1.7\n1 0 obj\n<< /Type /Catalog ${body} >>\nendobj\ntrailer << /Root 1 0 R >>\n%%EOF\n`, "latin1");

const read = async (actor: Actor, id: string) => {
  const { stream } = await openProjectFile(actor, id);
  return Buffer.from(await new Response(stream).arrayBuffer());
};

describe("almacén privado en la nube", () => {
  it("con la clave, guarda y entrega desde Vercel Blob privado, nunca en la carpeta local", async () => {
    const { projectId, recordId } = await setup();
    const bytes = pdf("% versión 1");
    const { id } = await uploadProjectFile(manager, projectId, recordId, { name: "Plano.pdf", bytes });
    const [row] = await getDb().select().from(projectFile).where(eq(projectFile.id, id));
    expect(row.storage).toBe("blob");
    expect(row.storageKey).toMatch(/^privado\/[0-9a-f-]{36}$/);
    expect(store.get(row.storageKey)?.access).toBe("private");
    expect(await read(manager, id)).toEqual(bytes);
    expect(readdirSync(folder)).toEqual([]);
  });

  it("un PDF rechazado no queda en el almacén", async () => {
    const { projectId, recordId } = await setup();
    const before = [...store.keys()].filter((key) => key.startsWith("privado/")).length;
    await expect(
      uploadProjectFile(manager, projectId, recordId, { name: "x.pdf", bytes: pdf("/OpenAction << /S /JavaScript /JS (x) >>") }),
    ).rejects.toEqual(code("datos_invalidos"));
    expect([...store.keys()].filter((key) => key.startsWith("privado/"))).toHaveLength(before);
  });

  it("la subida directa pasa por la cuarentena y sale de ella revisada", async () => {
    const { projectId, recordId } = await setup();
    const pathname = `cuarentena/${projectId}/${recordId}/plano-abc123.pdf`;
    expect(await authorizeDirectUpload(manager, projectId, recordId, pathname)).toEqual([
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ]);
    store.set(pathname, { bytes: pdf(), uploadedAt: new Date(), access: "private" });

    const { id } = await uploadProjectFileFromQuarantine(manager, projectId, recordId, { pathname, name: "Plano.pdf" });
    expect(store.has(pathname)).toBe(false);
    expect(await read(manager, id)).toEqual(pdf());

    // Un PDF peligroso subido directo también se rechaza y se borra de la cuarentena.
    const bad = `cuarentena/${projectId}/${recordId}/malo-xyz.pdf`;
    store.set(bad, { bytes: pdf("/OpenAction << /S /JavaScript /JS (x) >>"), uploadedAt: new Date(), access: "private" });
    await expect(uploadProjectFileFromQuarantine(manager, projectId, recordId, { pathname: bad, name: "malo.pdf" })).rejects.toEqual(
      code("datos_invalidos"),
    );
    expect(store.has(bad)).toBe(false);
  });

  it("nadie puede tomar un archivo de la cuarentena de otro registro ni salirse de ella", async () => {
    const [mine, other] = [await setup(), await setup()];
    const theirs = `cuarentena/${other.projectId}/${other.recordId}/plano-otro.pdf`;
    store.set(theirs, { bytes: pdf(), uploadedAt: new Date(), access: "private" });

    for (const pathname of [theirs, `cuarentena/${mine.projectId}/${mine.recordId}/../x.pdf`, "privado/otro"]) {
      await expect(
        uploadProjectFileFromQuarantine(manager, mine.projectId, mine.recordId, { pathname, name: "x.pdf" }),
      ).rejects.toEqual(code("datos_invalidos"));
      await expect(authorizeDirectUpload(manager, mine.projectId, mine.recordId, pathname)).rejects.toEqual(code("datos_invalidos"));
    }
    // Un gestor no asignado no consigue el permiso ni borra el archivo.
    await expect(
      uploadProjectFileFromQuarantine(otherManager, other.projectId, other.recordId, { pathname: theirs, name: "x.pdf" }),
    ).rejects.toEqual(code("no_encontrado"));
    await expect(authorizeDirectUpload(otherManager, other.projectId, other.recordId, theirs)).rejects.toEqual(code("no_encontrado"));
    expect(store.has(theirs)).toBe(true);
  });

  it("cada registro acepta solo sus tipos, y sin la clave no hay subida directa", async () => {
    const { projectId, recordId } = await setup("foto");
    const pathname = `cuarentena/${projectId}/${recordId}/foto.jpg`;
    expect(await authorizeDirectUpload(manager, projectId, recordId, pathname)).toEqual(["image/jpeg", "image/png", "image/webp"]);
    delete process.env.PRIVATE_BLOB_READ_WRITE_TOKEN;
    await expect(authorizeDirectUpload(manager, projectId, recordId, pathname)).rejects.toEqual(code("no_disponible"));
  });

  it("en producción funciona con la clave y no con archivos locales", async () => {
    const { projectId, recordId } = await setup();
    delete process.env.PRIVATE_BLOB_READ_WRITE_TOKEN;
    const local = await uploadProjectFile(manager, projectId, recordId, { name: "local.pdf", bytes: pdf("% local") });
    process.env.PRIVATE_BLOB_READ_WRITE_TOKEN = "clave-ficticia";

    const env = process.env as Record<string, string | undefined>;
    const previous = env.NODE_ENV;
    env.NODE_ENV = "production";
    try {
      const cloud = await uploadProjectFile(manager, projectId, recordId, { name: "nube.pdf", bytes: pdf("% nube") });
      expect(await read(manager, cloud.id)).toEqual(pdf("% nube"));
      await expect(openProjectFile(manager, local.id)).rejects.toEqual(code("no_disponible"));
    } finally {
      env.NODE_ENV = previous;
    }
  });

  it("la limpieza borra solo lo que quedó en cuarentena hace tiempo", async () => {
    const old = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    store.set("cuarentena/viejo/archivo.pdf", { bytes: pdf(), uploadedAt: old, access: "private" });
    store.set("cuarentena/nuevo/archivo.pdf", { bytes: pdf(), uploadedAt: new Date(), access: "private" });
    expect(await removeStaleQuarantine(new Date(Date.now() - 24 * 60 * 60 * 1000))).toBeGreaterThanOrEqual(1);
    expect(store.has("cuarentena/viejo/archivo.pdf")).toBe(false);
    expect(store.has("cuarentena/nuevo/archivo.pdf")).toBe(true);
  });
});
