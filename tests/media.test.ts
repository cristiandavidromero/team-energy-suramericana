import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { eq } from "drizzle-orm";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { auditEvent, mediaAsset } from "@/db/schema";
import { MAX_IMAGE_BYTES } from "@/lib/cms/media-limits";
import { checkMp4 } from "@/lib/cms/mp4";
import { roleNames } from "@/lib/roles";
import type { Actor } from "@/lib/server/access";
import { closeDb, getDb } from "@/lib/server/db";
import {
  authorizeUpload,
  getMedia,
  listMedia,
  setMediaArchived,
  updateMedia,
  uploadImage,
  uploadVideo,
} from "@/lib/server/media";
import { openLocalMedia, storeMedia } from "@/lib/server/media-storage";

import { clearLimits, signedIn } from "./helpers";

const code = (value: string) => expect.objectContaining({ code: value });
const details = { name: "Archivo ficticio", defaultAlt: "Descripción" };
const folder = mkdtempSync(path.join(os.tmpdir(), "team-energy-media-"));
process.env.LOCAL_MEDIA_DIR = folder;

let editor: Actor;
beforeAll(async () => {
  editor = (await signedIn(["editor"])).actor;
});
beforeEach(clearLimits);
afterAll(async () => {
  await closeDb();
  rmSync(folder, { recursive: true, force: true });
});

let shade = 0;
/** Foto de un color distinto cada vez. */
const picture = (width = 60, height = 40) =>
  sharp({ create: { width, height, channels: 3, background: { r: (shade += 7) % 256, g: shade % 199, b: 90 } } });

const box = (type: string, content: Buffer | string = "") => {
  const body = Buffer.from(content as string, "latin1");
  const header = Buffer.alloc(8);
  header.writeUInt32BE(body.length + 8);
  header.write(type, 4, "latin1");
  return Buffer.concat([header, body]);
};
const ftyp = box("ftyp", "isom");
const moov = box("moov", "trak avc1");
const mdat = (content = "imagen") => box("mdat", content);

describe("fotos", () => {
  it("las crea de nuevo en WebP, enderezadas y sin datos ocultos", async () => {
    const original = await picture(60, 40)
      .withExif({ IFD0: { Copyright: "SECRETO" }, IFD3: { GPSLatitude: "5/1 20/1 0/1", GPSLatitudeRef: "N" } })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    expect((await sharp(original).metadata()).exif).toBeDefined();

    // También elimina lo que alguien agregue al final del archivo.
    const { asset } = await uploadImage(editor, Buffer.concat([original, Buffer.from("<script>OCULTO")]), details);
    expect(asset).toMatchObject({ kind: "imagen", storage: "local", width: 40, height: 60 });
    expect(asset.url).toBe(`/medios/${asset.sha256}.webp`);

    const saved = readFileSync(path.join(folder, `${asset.sha256}.webp`));
    const metadata = await sharp(saved).metadata();
    expect(metadata).toMatchObject({ format: "webp" });
    expect(metadata.exif ?? metadata.xmp ?? metadata.orientation).toBeUndefined();
    expect(saved.includes("OCULTO")).toBe(false);
    expect(saved.length).toBe(asset.bytes);
  });

  it("reduce las fotos grandes", async () => {
    const { asset } = await uploadImage(editor, await picture(3000, 1500).png().toBuffer(), details);
    expect([asset.width, asset.height]).toEqual([2400, 1200]);
  });

  it("rechaza archivos falsos, dañados, vacíos, muy pesados o de otro formato", async () => {
    const jpeg = await picture(400, 400).jpeg().toBuffer();
    const files: Record<string, Buffer> = {
      programa: Buffer.from("MZ programa"),
      svg: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><script>1</script></svg>'),
      gif: await picture().gif().toBuffer(),
      incompleta: jpeg.subarray(0, Math.floor(jpeg.length / 2)),
      vacia: Buffer.alloc(0),
      pesada: Buffer.alloc(MAX_IMAGE_BYTES + 1),
      // Pesa poco, pero tiene 64 millones de píxeles.
      enorme: await sharp({ create: { width: 8000, height: 8000, channels: 3, background: "#000" } }).png().toBuffer(),
    };
    expect(files.enorme.length).toBeLessThan(MAX_IMAGE_BYTES);
    const before = readdirSync(folder).length;
    for (const [name, file] of Object.entries(files)) {
      await expect(uploadImage(editor, file, details), name).rejects.toEqual(code("datos_invalidos"));
    }
    await expect(uploadImage(editor, jpeg, { ...details, name: " " })).rejects.toThrow("Escriba un nombre");
    expect(readdirSync(folder)).toHaveLength(before);
  });

  it("no repite un archivo, aunque se suba varias veces a la vez", async () => {
    const photo = await picture().png().toBuffer();
    const results = await Promise.all([1, 2, 3, 4].map(() => uploadImage(editor, photo, details)));
    expect(new Set(results.map((r) => r.asset.id)).size).toBe(1);
    expect(results.filter((r) => !r.duplicate)).toHaveLength(1);
    expect(readdirSync(folder).filter((name) => name.endsWith(".tmp"))).toEqual([]);

    const { id } = results[0].asset;
    const events = await getDb().select().from(auditEvent).where(eq(auditEvent.entityId, id));
    expect(events).toHaveLength(1);

    await setMediaArchived(editor, id, true);
    await expect(uploadImage(editor, photo, details)).rejects.toEqual(code("conflicto"));
  });
});

describe("videos", () => {
  it("acepta un MP4 real preparado para la web, con su portada", async () => {
    const video = readFileSync("public/media/obra/cubiertas-urbanas-720.mp4");
    expect(checkMp4(video)).toBeUndefined();
    const { asset } = await uploadVideo(editor, video, await picture(128, 72).jpeg().toBuffer(), details);
    expect(asset).toMatchObject({ kind: "video", width: 128, height: 72, bytes: video.length });
    expect(asset.posterUrl).toMatch(/^\/medios\/[0-9a-f]{64}\.webp$/);
  });

  it("explica por qué no sirve un video", () => {
    const cases: [string, Buffer, string][] = [
      ["no es MP4", Buffer.from("MZ programa"), "no es un video MP4"],
      ["incompleto", Buffer.concat([ftyp, moov, mdat()]).subarray(0, -3), "no es un video MP4"],
      ["tamaño falso", Buffer.concat([ftyp, Buffer.from([0, 0, 0, 2]), Buffer.from("moov")]), "no es un video MP4"],
      ["tamaño de 64 bits falso", Buffer.concat([ftyp, Buffer.from([0, 0, 0, 1]), Buffer.from("moov"), Buffer.alloc(8, 255)]), "no es un video MP4"],
      ["otro formato", Buffer.concat([ftyp, box("moov", "hvc1"), mdat()]), "H.264"],
      ["sin optimizar", Buffer.concat([ftyp, mdat(), moov]), "Fast start"],
      ["ubicación", Buffer.concat([ftyp, box("moov", "avc1 ©xyz+05.33-072.39/"), mdat()]), "ubicación"],
      ["ubicación de Apple", Buffer.concat([ftyp, moov, mdat(), box("meta", "com.apple.quicktime.location.ISO6709")]), "ubicación"],
    ];
    for (const [name, file, message] of cases) expect(checkMp4(file), name).toContain(message);
    expect(checkMp4(Buffer.concat([ftyp, moov, mdat("loci en la imagen")]))).toBeUndefined();
  });

  it("no guarda nada si el video o la portada no sirven", async () => {
    const before = readdirSync(folder).length;
    const good = Buffer.concat([ftyp, moov, mdat("único")]);
    const poster = await picture().jpeg().toBuffer();
    await expect(uploadVideo(editor, Buffer.from("no"), poster, details)).rejects.toEqual(code("datos_invalidos"));
    await expect(uploadVideo(editor, good, Buffer.from("no"), details)).rejects.toEqual(code("datos_invalidos"));
    expect(readdirSync(folder)).toHaveLength(before);
  });
});

describe("almacén y permisos", () => {
  it("no entrega archivos con otros nombres o fuera de la carpeta", async () => {
    for (const name of ["../../package.json", "..%2f..%2fpackage.json", "a.webp", `${"a".repeat(64)}.svg`, `${"a".repeat(64)}.webp`]) {
      expect(await openLocalMedia(name), name).toBeUndefined();
    }
    await expect(storeMedia("../fuera", "webp", new Uint8Array([1]))).rejects.toThrow("no válido");
  });

  it("en producción no guarda ni entrega archivos locales", async () => {
    const { asset } = await uploadImage(editor, await picture().png().toBuffer(), details);
    const name = asset.url.replace("/medios/", "");
    const opened = await openLocalMedia(name);
    expect(opened).toMatchObject({ size: asset.bytes, contentType: "image/webp" });
    await opened?.file.close();

    vi.stubEnv("NODE_ENV", "production");
    try {
      expect(await openLocalMedia(name)).toBeUndefined();
      await expect(uploadImage(editor, await picture().png().toBuffer(), details)).rejects.toEqual(code("no_disponible"));
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("solo el Editor cambia la biblioteca; el Editor, el Publicador y el Administrador la ven", async () => {
    const { asset } = await uploadImage(editor, await picture().png().toBuffer(), details);
    const photo = await picture().png().toBuffer();
    const actions: Record<string, [string[], (actor: Actor) => Promise<unknown>]> = {
      ver: [["administrador", "editor", "publicador"], (a) => listMedia(a)],
      consultar: [["administrador", "editor", "publicador"], (a) => getMedia(a, [asset.id])],
      autorizar: [["editor"], (a) => authorizeUpload(a)],
      subirFoto: [["editor"], (a) => uploadImage(a, photo, details)],
      subirVideo: [["editor"], (a) => uploadVideo(a, photo, photo, details)],
      editar: [["editor"], (a) => updateMedia(a, asset.id, details)],
      archivar: [["editor"], (a) => setMediaArchived(a, asset.id, false)],
    };
    for (const role of roleNames) {
      await clearLimits();
      const { actor } = await signedIn([role]);
      for (const [name, [allowed, run]] of Object.entries(actions)) {
        const error: unknown = await run(actor).then(() => undefined, (e: unknown) => e);
        const denied = (error as { code?: string } | undefined)?.code === "sin_permiso";
        expect(denied, `${role}: ${name}`).toBe(!allowed.includes(role));
      }
    }
  });

  it("cambia el nombre, archiva y reactiva, y deja registro", async () => {
    const { asset } = await uploadImage(editor, await picture().png().toBuffer(), details);
    await updateMedia(editor, asset.id, { name: "Nombre nuevo", defaultAlt: "" });
    await setMediaArchived(editor, asset.id, true);
    const [saved] = await getDb().select().from(mediaAsset).where(eq(mediaAsset.id, asset.id));
    expect(saved).toMatchObject({ name: "Nombre nuevo", defaultAlt: "" });
    expect(saved.archivedAt).not.toBeNull();
    await setMediaArchived(editor, asset.id, false);
    await expect(setMediaArchived(editor, crypto.randomUUID(), true)).rejects.toEqual(code("no_encontrado"));

    const events = await getDb().select().from(auditEvent).where(eq(auditEvent.entityId, asset.id));
    expect(events.map((e) => e.action)).toEqual([
      "archivo.subido", "archivo.editado", "archivo.archivado", "archivo.reactivado",
    ]);
  });
});
