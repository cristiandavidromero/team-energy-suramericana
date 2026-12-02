import { randomBytes } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { Actor } from "@/lib/server/access";
import { closeDb } from "@/lib/server/db";
import { backupFiles, restoreFiles } from "@/lib/server/files-backup";
import { createRecord } from "@/lib/server/managed-projects";
import { uploadImage } from "@/lib/server/media";
import {
  createClientProject,
  createOrganization,
  setProjectManager,
} from "@/lib/server/organizations";
import { openProjectFile, uploadProjectFile } from "@/lib/server/project-files";

import { ownerUrl } from "./database";
import { clearLimits, signedIn } from "./helpers";

// Sustituto en memoria de los dos almacenes de Vercel Blob.
const store = vi.hoisted(
  () => new Map<string, { bytes: Buffer; access: string }>(),
);
vi.mock("@vercel/blob", () => {
  class BlobNotFoundError extends Error {}
  return {
    BlobNotFoundError,
    head: async (pathname: string, options: { token?: string }) => {
      if (!options.token) throw new Error("Falta la clave");
      if (!store.has(pathname)) throw new BlobNotFoundError();
      return { pathname, size: store.get(pathname)!.bytes.length };
    },
    put: async (
      pathname: string,
      body: Buffer,
      options: { token?: string; access: string; allowOverwrite?: boolean },
    ) => {
      if (!options.token) throw new Error("Falta la clave");
      if (store.has(pathname) && !options.allowOverwrite)
        throw new Error("Ya existe");
      store.set(pathname, { bytes: Buffer.from(body), access: options.access });
      return {
        pathname,
        url: `https://almacen.${options.access}.blob.vercel-storage.com/${pathname}`,
      };
    },
    get: async (
      pathname: string,
      options: { token?: string; access: string },
    ) => {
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
    list: async () => ({ blobs: [], hasMore: false }),
  };
});

const key = randomBytes(32);
const folder = mkdtempSync(
  path.join(os.tmpdir(), "team-energy-copia-archivos-"),
);
const pdf = (body: string) =>
  Buffer.from(
    `%PDF-1.7\n1 0 obj\n<< /Type /Catalog ${body} >>\nendobj\ntrailer << /Root 1 0 R >>\n%%EOF\n`,
    "latin1",
  );

let manager: Actor;
const files: { id: string; bytes: Buffer }[] = [];

beforeAll(async () => {
  vi.stubEnv(
    "PRIVATE_BLOB_READ_WRITE_TOKEN",
    "vercel_blob_rw_Privado1_secreto",
  );
  vi.stubEnv("PUBLIC_BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_Publico1_secreto");
  await clearLimits();
  const admin = (await signedIn(["administrador"])).actor;
  manager = (await signedIn(["gestor_proyectos"])).actor;
  const editor = (await signedIn(["editor"])).actor;

  const { id: organizationId } = await createOrganization(
    admin,
    "Empresa de la copia de archivos",
  );
  const { id: projectId } = await createClientProject(
    admin,
    organizationId,
    "Proyecto ficticio",
  );
  await setProjectManager(admin, projectId, manager.userId, true);
  const { id: recordId } = await createRecord(manager, projectId, "documento", {
    data: { nombre: "Plano ficticio", categoria: "plano", descripcion: "" },
    stageId: "",
  });
  for (const body of ["% plano uno", "% plano dos"]) {
    const bytes = pdf(body);
    const { id } = await uploadProjectFile(manager, projectId, recordId, {
      name: "Plano.pdf",
      bytes,
    });
    files.push({ id, bytes });
  }
  const photo = await sharp({
    create: {
      width: 40,
      height: 30,
      channels: 3,
      background: { r: 10, g: 90, b: 200 },
    },
  })
    .png()
    .toBuffer();
  await uploadImage(editor, photo, {
    name: "Foto ficticia",
    defaultAlt: "Descripción",
  });
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeDb();
  rmSync(folder, { recursive: true, force: true });
});

const read = async (id: string) =>
  Buffer.from(
    await new Response(
      (await openProjectFile(manager, id)).stream,
    ).arrayBuffer(),
  );
const privateKeys = () =>
  [...store.keys()].filter((name) => name.startsWith("privado/"));
const mediaKeys = () =>
  [...store.keys()].filter((name) => name.startsWith("medios/"));

describe("copia de los archivos", () => {
  it("copia los archivos privados cifrados y las fotos públicas, y después solo lo nuevo", async () => {
    const first = await backupFiles(ownerUrl, folder, key);
    expect(first).toEqual({
      privados: { nuevos: 2, yaEstaban: 0 },
      medios: { nuevos: 1, yaEstaban: 0 },
      problemas: [],
    });
    for (const name of readdirSync(path.join(folder, "privados"))) {
      const copy = readFileSync(path.join(folder, "privados", name));
      expect(copy.subarray(0, 8).toString()).toBe("TECOPIA1");
      expect(copy.includes(Buffer.from("plano"))).toBe(false);
    }
    const again = await backupFiles(ownerUrl, folder, key);
    expect(again).toEqual({
      privados: { nuevos: 0, yaEstaban: 2 },
      medios: { nuevos: 0, yaEstaban: 1 },
      problemas: [],
    });
  });

  it("restaura lo que falta en los almacenes, idéntico, sin tocar lo que existe", async () => {
    const [lostPrivate] = privateKeys();
    const kept = privateKeys()[1];
    const keptBytes = store.get(kept)!.bytes;
    const [lostMedia] = mediaKeys();
    store.delete(lostPrivate);
    store.delete(lostMedia);

    const result = await restoreFiles(ownerUrl, folder, key);
    expect(result).toEqual({ restaurados: 2, presentes: 1, problemas: [] });
    for (const file of files) expect(await read(file.id)).toEqual(file.bytes);
    expect(store.get(kept)!.bytes).toEqual(keptBytes);
    expect(store.get(lostMedia)?.access).toBe("public");
  });

  it("con otra clave no restaura nada y lo informa", async () => {
    const [lost] = privateKeys();
    const saved = store.get(lost)!;
    store.delete(lost);
    const result = await restoreFiles(ownerUrl, folder, randomBytes(32));
    expect(result.restaurados).toBe(0);
    expect(result.problemas).toEqual([
      expect.stringContaining("La clave no coincide"),
    ]);
    store.set(lost, saved);
  });

  it("informa los archivos dañados o perdidos en lugar de copiarlos", async () => {
    const [damaged, missing] = privateKeys();
    store.get(damaged)!.bytes = pdf("% cambiado");
    store.delete(missing);
    rmSync(path.join(folder, "privados"), { recursive: true });

    const backup = await backupFiles(ownerUrl, folder, key);
    expect(backup.privados.nuevos).toBe(0);
    expect(backup.problemas).toEqual([
      expect.stringContaining("no coincide con la base"),
      expect.stringContaining("no está en el almacén"),
    ]);
    const restore = await restoreFiles(ownerUrl, folder, key);
    expect(restore.problemas).toEqual([
      expect.stringContaining("no está en la copia"),
    ]);
  });

  it("sin la clave de un almacén se detiene con un mensaje claro", async () => {
    vi.stubEnv("PRIVATE_BLOB_READ_WRITE_TOKEN", "");
    try {
      await expect(backupFiles(ownerUrl, folder, key)).rejects.toThrow(
        "PRIVATE_BLOB_READ_WRITE_TOKEN",
      );
    } finally {
      vi.stubEnv(
        "PRIVATE_BLOB_READ_WRITE_TOKEN",
        "vercel_blob_rw_Privado1_secreto",
      );
    }
  });
});
