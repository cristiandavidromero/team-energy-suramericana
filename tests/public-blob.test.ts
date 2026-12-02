import { readFileSync } from "node:fs";

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { Actor } from "@/lib/server/access";
import { closeDb } from "@/lib/server/db";
import { cleanupExpired } from "@/lib/server/maintenance";
import {
  authorizeDirectMediaUpload,
  deleteMedia,
  mediaUploadMode,
  uploadImage,
  uploadVideoFromQuarantine,
} from "@/lib/server/media";

import { clearLimits, signedIn } from "./helpers";

// Sustituto en memoria de Vercel Blob: comprueba cómo lo usa el CMS, no el servicio real.
const store = vi.hoisted(() => new Map<string, { bytes: Buffer; uploadedAt: Date; access: string; cache?: number }>());
vi.mock("@vercel/blob", () => ({
  put: async (
    pathname: string,
    body: Buffer,
    options: { token?: string; access: string; allowOverwrite?: boolean; cacheControlMaxAge?: number },
  ) => {
    if (!options.token) throw new Error("Falta la clave");
    if (store.has(pathname) && !options.allowOverwrite) throw new Error("Ya existe");
    store.set(pathname, { bytes: Buffer.from(body), uploadedAt: new Date(), access: options.access, cache: options.cacheControlMaxAge });
    return { pathname, url: `https://almacen.public.blob.vercel-storage.com/${pathname}` };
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
const details = { name: "Archivo ficticio", defaultAlt: "Descripción" };
const video = readFileSync("public/media/obra/cubiertas-urbanas-720.mp4");

let shade = 0;
async function picture() {
  const sharp = (await import("sharp")).default;
  return sharp({ create: { width: 64, height: 36, channels: 3, background: { r: (shade += 11) % 256, g: 80, b: 140 } } })
    .jpeg()
    .toBuffer();
}

const quarantine = (name: string, bytes: Buffer) =>
  store.set(`cuarentena/medios/${name}`, { bytes, uploadedAt: new Date(), access: "public" });

let editor: Actor;
beforeAll(async () => {
  vi.stubEnv("PUBLIC_BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_AbC123_secreto");
  editor = (await signedIn(["editor"])).actor;
});
beforeEach(async () => {
  store.clear();
  await clearLimits();
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeDb();
});

describe("almacén público de Vercel Blob", () => {
  it("guarda las fotos en medios/ con su huella y una caché larga, aun en producción", async () => {
    vi.stubEnv("NODE_ENV", "production");
    try {
      const { asset } = await uploadImage(editor, await picture(), details);
      expect(asset.storage).toBe("blob");
      expect(asset.url).toMatch(/^https:\/\/almacen\.public\.blob\.vercel-storage\.com\/medios\/[0-9a-f]{64}\.webp$/);
      const [pathname] = [...store.keys()];
      expect(store.get(pathname)).toMatchObject({ access: "public", cache: 365 * 24 * 60 * 60 });
    } finally {
      vi.unstubAllEnvs();
      vi.stubEnv("PUBLIC_BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_AbC123_secreto");
    }
  });

  it("subir dos veces la misma foto no falla ni la duplica", async () => {
    const photo = await picture();
    const first = await uploadImage(editor, photo, details);
    const second = await uploadImage(editor, photo, details);
    expect(second).toMatchObject({ duplicate: true, asset: { id: first.asset.id } });
  });

  it("los videos van directo a la cuarentena y el servidor los revisa", async () => {
    expect(await mediaUploadMode(editor)).toEqual({ direct: true });
    quarantine("video-x1Y2.mp4", video);
    const { asset } = await uploadVideoFromQuarantine(editor, "cuarentena/medios/video-x1Y2.mp4", await picture(), details);
    expect(asset).toMatchObject({ kind: "video", storage: "blob", bytes: video.length });
    expect(asset.url).toMatch(/\/medios\/[0-9a-f]{64}\.mp4$/);
    expect(asset.posterUrl).toMatch(/\/medios\/[0-9a-f]{64}\.webp$/);
    expect([...store.keys()].filter((key) => key.startsWith("cuarentena/"))).toEqual([]);
  });

  it("un video que no sirve se rechaza y se borra de la cuarentena", async () => {
    quarantine("video-malo.mp4", Buffer.from("MZ programa"));
    await expect(
      uploadVideoFromQuarantine(editor, "cuarentena/medios/video-malo.mp4", await picture(), details),
    ).rejects.toEqual(code("datos_invalidos"));
    expect([...store.keys()]).toEqual([]);
  });

  it("solo permite rutas dentro de la cuarentena de la biblioteca", async () => {
    expect(await authorizeDirectMediaUpload(editor, "cuarentena/medios/video.mp4")).toEqual(["video/mp4"]);
    for (const pathname of [
      "medios/abc.mp4",
      "privado/abc",
      "cuarentena/otro/video.mp4",
      "cuarentena/medios/../medios/abc.mp4",
      "cuarentena/medios/a/b.mp4",
    ]) {
      await expect(authorizeDirectMediaUpload(editor, pathname), pathname).rejects.toEqual(code("datos_invalidos"));
      await expect(uploadVideoFromQuarantine(editor, pathname, await picture(), details), pathname).rejects.toEqual(
        code("datos_invalidos"),
      );
    }
  });

  it("sin permiso no entrega el permiso de subida ni toca la cuarentena", async () => {
    const { actor } = await signedIn(["publicador"]);
    quarantine("video-ajeno.mp4", video);
    await expect(authorizeDirectMediaUpload(actor, "cuarentena/medios/video.mp4")).rejects.toEqual(code("sin_permiso"));
    await expect(mediaUploadMode(actor)).rejects.toEqual(code("sin_permiso"));
    await expect(
      uploadVideoFromQuarantine(actor, "cuarentena/medios/video-ajeno.mp4", await picture(), details),
    ).rejects.toEqual(code("sin_permiso"));
    expect(store.has("cuarentena/medios/video-ajeno.mp4")).toBe(true);
  });

  it("la limpieza diaria borra los videos que no se terminaron de subir", async () => {
    quarantine("video-viejo.mp4", video);
    store.get("cuarentena/medios/video-viejo.mp4")!.uploadedAt = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    quarantine("video-nuevo.mp4", video);
    const result = await cleanupExpired();
    expect(result.mediaQuarantine).toBe(1);
    expect(store.has("cuarentena/medios/video-nuevo.mp4")).toBe(true);
  });

  it("al eliminar un archivo sin usar, también se borra del almacén (con su portada)", async () => {
    const photo = await uploadImage(editor, await picture(), details);
    quarantine("video-borrar.mp4", video);
    const clip = await uploadVideoFromQuarantine(editor, "cuarentena/medios/video-borrar.mp4", await picture(), details);
    // Si el video ya estaba (otra prueba lo subió), conserva su portada: la nueva no queda guardada.
    expect([...store.keys()].filter((key) => key.startsWith("medios/"))).toHaveLength(clip.duplicate ? 2 : 3);
    await deleteMedia(editor, photo.asset.id);
    await deleteMedia(editor, clip.asset.id);
    expect([...store.keys()]).toEqual([]);
  });

  it("el optimizador de imágenes solo acepta fotos de este almacén", async () => {
    vi.resetModules();
    const { default: config } = await import("@/next.config");
    expect(config.images?.remotePatterns).toEqual([
      { protocol: "https", hostname: "abc123.public.blob.vercel-storage.com", pathname: "/medios/**", search: "" },
    ]);
  });
});
