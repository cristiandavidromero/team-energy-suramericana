import { randomBytes } from "node:crypto";

import { and, eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { auditEvent, contentEntry, contentRedirect, contentRevision, contentRevisionMedia, mediaAsset } from "@/db/schema";
import { projectPublishSchema, type ProjectData } from "@/lib/cms/project-data";
import { roleNames } from "@/lib/roles";
import type { Actor } from "@/lib/server/access";
import {
  createEntry,
  deleteEntry,
  getEntry,
  getRevisionForPreview,
  listEntries,
  moveEntry,
  publishEntry,
  restoreRevision,
  returnToDraft,
  saveDraft,
  setEntryHidden,
  submitForReview,
} from "@/lib/server/content";
import { closeDb, getDb } from "@/lib/server/db";
import { deleteMedia } from "@/lib/server/media";

import { clearLimits, signedIn } from "./helpers";

const code = (value: string) => expect.objectContaining({ code: value });
const suffix = () => randomBytes(5).toString("hex");

function project(changes: Partial<ProjectData> = {}): ProjectData {
  return {
    slug: `proyecto-${suffix()}`,
    name: "Proyecto ficticio",
    scope: "Alcance ficticio",
    details: "",
    status: "culminado",
    power: 10,
    powerUnit: "kW",
    kinds: ["on-grid"],
    featured: false,
    specs: [],
    gallery: [],
    galleryNote: "",
    video: null,
    ...changes,
  };
}

async function asset(kind: "imagen" | "video" = "imagen", archived = false) {
  const [row] = await getDb()
    .insert(mediaAsset)
    .values({
      kind,
      storage: "local",
      name: "ficticio",
      url: `/ficticio/${suffix()}`,
      posterUrl: kind === "video" ? "/ficticio/portada" : null,
      width: 10,
      height: 10,
      blurDataUrl: "data:,",
      sha256: suffix() + suffix(),
      bytes: 1,
      archivedAt: archived ? new Date() : null,
    })
    .returning();
  return row.id;
}

let editor: Actor;
let publisher: Actor;

beforeAll(async () => {
  editor = (await signedIn(["editor"])).actor;
  publisher = (await signedIn(["publicador"])).actor;
});
beforeEach(clearLimits);
afterAll(closeDb);

/** Crea, envía y publica un proyecto. */
async function published(data = project()) {
  const created = await createEntry(editor, "proyecto", data);
  await submitForReview(editor, "proyecto", created.id, created.revisionId);
  await publishEntry(publisher, "proyecto", created.id, created.revisionId);
  return { ...created, data };
}

/** Guarda, envía y publica una revisión nueva. */
async function update(id: string, base: string, data: ProjectData) {
  const { revisionId } = await saveDraft(editor, "proyecto", id, base, data);
  await submitForReview(editor, "proyecto", id, revisionId);
  await publishEntry(publisher, "proyecto", id, revisionId);
  return revisionId;
}

const row = async (id: string) => (await getDb().select().from(contentEntry).where(eq(contentEntry.id, id)))[0];

describe("publicación", () => {
  it("pasa de borrador a revisión, publicado y oculto", async () => {
    const state = async (id: string) => {
      const { visibility, draft } = await getEntry(publisher, "proyecto", id);
      return [visibility, draft];
    };
    const { id, revisionId } = await createEntry(editor, "proyecto", project());
    expect(await state(id)).toEqual(["sin_publicar", "borrador"]);
    expect((await row(id)).slug).toBeNull();

    await submitForReview(editor, "proyecto", id, revisionId);
    expect(await state(id)).toEqual(["sin_publicar", "en_revision"]);
    await returnToDraft(publisher, "proyecto", id, revisionId);
    expect(await state(id)).toEqual(["sin_publicar", "borrador"]);

    await submitForReview(editor, "proyecto", id, revisionId);
    await publishEntry(publisher, "proyecto", id, revisionId);
    expect(await state(id)).toEqual(["publicado", "sin_cambios"]);

    await setEntryHidden(publisher, "proyecto", id, true);
    expect(await state(id)).toEqual(["oculto", "sin_cambios"]);
    await setEntryHidden(publisher, "proyecto", id, false);

    const actions = await getDb().select({ action: auditEvent.action }).from(auditEvent).where(eq(auditEvent.entityId, id));
    expect(actions.map((a) => a.action.replace("contenido.", ""))).toEqual([
      "creado", "enviado_a_revision", "devuelto", "enviado_a_revision", "publicado", "ocultado", "mostrado",
    ]);
  });

  it("el sitio conserva la versión publicada mientras se prepara otra", async () => {
    const { id, revisionId, data } = await published();
    await saveDraft(editor, "proyecto", id, revisionId, { ...data, name: "Cambio sin publicar" });
    expect(await row(id)).toMatchObject({ publishedRevisionId: revisionId, slug: data.slug });
    expect(await getEntry(editor, "proyecto", id)).toMatchObject({ visibility: "publicado", draft: "borrador" });
  });

  it("no publica sin revisión previa ni una versión distinta a la enviada", async () => {
    const data = project();
    const { id, revisionId } = await createEntry(editor, "proyecto", data);
    await expect(publishEntry(publisher, "proyecto", id, revisionId)).rejects.toEqual(code("conflicto"));
    await submitForReview(editor, "proyecto", id, revisionId);

    const next = await saveDraft(editor, "proyecto", id, revisionId, { ...data, name: "Cambio de último momento" });
    await expect(publishEntry(publisher, "proyecto", id, revisionId)).rejects.toEqual(code("conflicto"));
    await expect(publishEntry(publisher, "proyecto", id, next.revisionId)).rejects.toEqual(code("conflicto"));
    await expect(setEntryHidden(publisher, "proyecto", id, true)).rejects.toEqual(code("conflicto"));
  });

  it("al editar y publicar a la vez, nunca se publica un cambio sin revisar", async () => {
    for (let i = 0; i < 5; i++) {
      const data = project();
      const { id, revisionId } = await createEntry(editor, "proyecto", data);
      await submitForReview(editor, "proyecto", id, revisionId);
      await Promise.allSettled([
        saveDraft(editor, "proyecto", id, revisionId, { ...data, name: "Sin revisar" }),
        publishEntry(publisher, "proyecto", id, revisionId),
      ]);
      expect([null, revisionId]).toContain((await row(id)).publishedRevisionId);
    }
  });

  it("guarda borradores incompletos, pero no los envía a revisión", async () => {
    const draft = project({ slug: "", name: "", scope: "", power: null });
    const { id, revisionId } = await createEntry(editor, "proyecto", draft);
    await expect(submitForReview(editor, "proyecto", id, revisionId)).rejects.toThrow("Escriba el nombre.");
  });

  it("muestra un mensaje para cada regla", async () => {
    const photo = crypto.randomUUID();
    const cases: [Partial<ProjectData>, string][] = [
      [{ slug: "Con Espacios" }, "minúsculas"],
      [{ scope: "" }, "alcance"],
      [{ power: null }, "potencia"],
      [{ kinds: ["on-grid", "on-grid"] }, "tipos repetidos"],
      [{ specs: [{ label: "Inversor", value: "" }] }, "Complete el dato"],
      [{ gallery: [{ assetId: photo, alt: "" }] }, "Describa la foto"],
      [{ gallery: [{ assetId: photo, alt: "a" }, { assetId: photo, alt: "b" }] }, "fotos repetidas"],
      [{ video: { source: "youtube", url: "https://otro-sitio.example/v", title: "Título", caption: "" } }, "YouTube"],
      [{ video: { source: "youtube", url: "https://youtu.be/dQw4w9WgXcQ", title: "", caption: "" } }, "título del video"],
    ];
    for (const [changes, message] of cases) {
      const result = projectPublishSchema.safeParse(project(changes));
      expect(result.error?.issues[0].message, message).toContain(message);
    }
    expect(projectPublishSchema.safeParse(project()).success).toBe(true);
  });

  it("rechaza datos con otra estructura", async () => {
    for (const extra of [{ html: "<script>" }, { power: -1 }, { status: "otro" }, { name: "x".repeat(121) }]) {
      await expect(createEntry(editor, "proyecto", { ...project(), ...extra })).rejects.toThrow();
    }
  });
});

describe("revisiones", () => {
  it("si dos personas guardan a la vez, solo se guarda un cambio", async () => {
    const data = project();
    const { id, revisionId } = await createEntry(editor, "proyecto", data);
    const other = (await signedIn(["editor"])).actor;
    const results = await Promise.allSettled([
      saveDraft(editor, "proyecto", id, revisionId, { ...data, name: "Cambio A" }),
      saveDraft(other, "proyecto", id, revisionId, { ...data, name: "Cambio B" }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")).toMatchObject({ reason: { code: "conflicto" } });
    expect((await getEntry(editor, "proyecto", id)).history.map((h) => h.number)).toEqual([2, 1]);
  });

  it("guardar sin cambios no crea otra revisión ni cancela el envío", async () => {
    const data = project();
    const { id, revisionId } = await createEntry(editor, "proyecto", data);
    await submitForReview(editor, "proyecto", id, revisionId);
    expect(await saveDraft(editor, "proyecto", id, revisionId, data)).toEqual({ revisionId, revisionNumber: 1 });
    expect(await getEntry(editor, "proyecto", id)).toMatchObject({ draft: "en_revision", revisionNumber: 1 });
  });

  it("restaurar crea un borrador nuevo sin cambiar el sitio ni el historial", async () => {
    const first = await published();
    const second = await update(first.id, first.revisionId, { ...first.data, name: "Versión 2" });
    await restoreRevision(publisher, "proyecto", first.id, first.revisionId, second);

    const entry = await getEntry(publisher, "proyecto", first.id);
    expect(entry).toMatchObject({ revisionNumber: 3, draft: "borrador", publishedRevisionId: second });
    expect(entry.data).toEqual(first.data);
    expect(entry.history.map((h) => [h.number, h.restoredFrom])).toEqual([[3, 1], [2, null], [1, null]]);
    await expect(
      restoreRevision(publisher, "proyecto", first.id, first.revisionId, second),
    ).rejects.toEqual(code("conflicto"));
  });

  it("no usa ni muestra revisiones de otro contenido", async () => {
    const [a, b] = [await published(), await published()];
    await expect(getRevisionForPreview(editor, "proyecto", a.id, b.revisionId)).rejects.toEqual(code("no_encontrado"));
    await expect(restoreRevision(publisher, "proyecto", a.id, b.revisionId, a.revisionId)).rejects.toEqual(
      code("no_encontrado"),
    );
    await expect(getEntry(editor, "proyecto", "no-es-un-id")).rejects.toEqual(code("no_encontrado"));
  });
});

describe("direcciones", () => {
  it("guarda las anteriores, no las cede y permite volver a ellas", async () => {
    const { id, revisionId, data } = await published();
    const renamed = { ...data, slug: `nuevo-${suffix()}` };
    const second = await update(id, revisionId, renamed);
    const redirects = () => getDb().select().from(contentRedirect).where(eq(contentRedirect.entryId, id));
    expect(await redirects()).toMatchObject([{ slug: data.slug }]);

    for (const slug of [data.slug, renamed.slug]) {
      const other = await createEntry(editor, "proyecto", project({ slug }));
      await expect(submitForReview(editor, "proyecto", other.id, other.revisionId)).rejects.toEqual(code("conflicto"));
    }

    await update(id, second, data);
    expect((await row(id)).slug).toBe(data.slug);
    expect(await redirects()).toMatchObject([{ slug: renamed.slug }]);
  });

  it("dos proyectos no publican a la vez la misma dirección", async () => {
    const slug = `igual-${suffix()}`;
    const entries = [];
    for (let i = 0; i < 2; i++) {
      const entry = await createEntry(editor, "proyecto", project({ slug }));
      await submitForReview(editor, "proyecto", entry.id, entry.revisionId);
      entries.push(entry);
    }
    const results = await Promise.allSettled(
      entries.map((entry) => publishEntry(publisher, "proyecto", entry.id, entry.revisionId)),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")).toMatchObject({ reason: { code: "conflicto" } });
  });
});

describe("fotos y videos", () => {
  it("deben existir y ser del tipo correcto, y quedan registrados en la revisión", async () => {
    const [photo, video] = [await asset(), await asset("video")];
    const gallery = (assetId: string) => project({ gallery: [{ assetId, alt: "Foto" }] });
    await expect(createEntry(editor, "proyecto", gallery(crypto.randomUUID()))).rejects.toEqual(code("datos_invalidos"));
    await expect(createEntry(editor, "proyecto", gallery(video))).rejects.toEqual(code("datos_invalidos"));

    const { revisionId } = await createEntry(editor, "proyecto", {
      ...gallery(photo),
      video: { source: "archivo", assetId: video, title: "Video", caption: "" },
    });
    const used = await getDb().select().from(contentRevisionMedia).where(eq(contentRevisionMedia.revisionId, revisionId));
    expect(used.map((u) => u.assetId).sort()).toEqual([photo, video].sort());
  });

  it("un archivo archivado se conserva donde ya se usa, pero no se agrega en otro lugar", async () => {
    const photo = await asset();
    const gallery = [{ assetId: photo, alt: "Foto" }];
    const { id, revisionId, data } = await published(project({ gallery }));
    await getDb().update(mediaAsset).set({ archivedAt: new Date() }).where(eq(mediaAsset.id, photo));

    await expect(saveDraft(editor, "proyecto", id, revisionId, { ...data, name: "Otro nombre" })).resolves.toBeDefined();
    await expect(createEntry(editor, "proyecto", project({ gallery }))).rejects.toEqual(code("datos_invalidos"));
  });
});

describe("permisos y orden", () => {
  it("cada rol solo hace lo que le corresponde", async () => {
    const { id, revisionId, data } = await published();
    const actions: Record<string, [allowed: string[], run: (actor: Actor) => Promise<unknown>]> = {
      // El administrador ve los contenidos para poder eliminarlos.
      ver: [["administrador", "editor", "publicador"], (a) => listEntries(a, "proyecto")],
      abrir: [["administrador", "editor", "publicador"], (a) => getEntry(a, "proyecto", id)],
      previsualizar: [["administrador", "editor", "publicador"], (a) => getRevisionForPreview(a, "proyecto", id, revisionId)],
      crear: [["editor"], (a) => createEntry(a, "proyecto", project())],
      guardar: [["editor"], (a) => saveDraft(a, "proyecto", id, revisionId, data)],
      enviar: [["editor"], (a) => submitForReview(a, "proyecto", id, revisionId)],
      devolver: [["publicador"], (a) => returnToDraft(a, "proyecto", id, revisionId)],
      publicar: [["publicador"], (a) => publishEntry(a, "proyecto", id, revisionId)],
      ocultar: [["publicador"], (a) => setEntryHidden(a, "proyecto", id, false)],
      restaurar: [["publicador"], (a) => restoreRevision(a, "proyecto", id, revisionId, revisionId)],
      mover: [["publicador"], (a) => moveEntry(a, "proyecto", id, "subir")],
    };
    for (const role of roleNames) {
      await clearLimits();
      const { actor } = await signedIn([role]);
      for (const [name, [allowed, run]] of Object.entries(actions)) {
        // Puede fallar por otra regla, pero no por permisos (o al revés).
        const error: unknown = await run(actor).then(() => undefined, (e: unknown) => e);
        const denied = (error as { code?: string } | undefined)?.code === "sin_permiso";
        expect(denied, `${role}: ${name}`).toBe(!allowed.includes(role));
      }
    }
  });

  it("cambia el orden sin repetir lugares, aunque lleguen varios cambios a la vez", async () => {
    const entries = [await published(), await published(), await published()];
    await Promise.all([
      moveEntry(publisher, "proyecto", entries[2].id, "subir"),
      moveEntry(publisher, "proyecto", entries[0].id, "bajar"),
      moveEntry(publisher, "proyecto", entries[1].id, "subir"),
    ]);
    const positions = (await getDb().select({ p: contentEntry.position }).from(contentEntry)).map((e) => e.p);
    expect(positions.toSorted((a, b) => a - b)).toEqual(positions.map((_, i) => i + 1));

    const last = (await listEntries(editor, "proyecto")).at(-1);
    await moveEntry(publisher, "proyecto", last?.id ?? "", "bajar");
    expect((await listEntries(editor, "proyecto")).at(-1)?.id).toBe(last?.id);
  });

  it("si algo falla, no quedan revisiones a medias", async () => {
    const { id, revisionId, data } = await published();
    await expect(
      saveDraft(editor, "proyecto", id, revisionId, {
        ...data,
        gallery: [{ assetId: crypto.randomUUID(), alt: "No existe" }],
      }),
    ).rejects.toEqual(code("datos_invalidos"));
    const revisions = await getDb()
      .select()
      .from(contentRevision)
      .where(and(eq(contentRevision.entryId, id)));
    expect(revisions).toHaveLength(1);
  });
});

describe("eliminar archivos de la biblioteca", () => {
  const exists = async (id: string) => (await getDb().select().from(mediaAsset).where(eq(mediaAsset.id, id))).length > 0;

  it("borra un archivo subido que nada usa y lo deja en la auditoría", async () => {
    const id = await asset();
    await expect(deleteMedia(editor, id)).resolves.toEqual({ name: "ficticio" });
    expect(await exists(id)).toBe(false);
    const [event] = await getDb().select().from(auditEvent).where(and(eq(auditEvent.entityId, id), eq(auditEvent.action, "archivo.eliminado")));
    expect(event).toMatchObject({ actorId: editor.userId, details: { nombre: "ficticio", tipo: "imagen" } });
  });

  it("no borra uno que usa alguna versión de un contenido, aunque ya no esté en la última", async () => {
    const photo = await asset();
    const { id, revisionId } = await createEntry(editor, "proyecto", project({ gallery: [{ assetId: photo, alt: "Foto" }] }));
    await saveDraft(editor, "proyecto", id, revisionId, project({ gallery: [] }));
    await expect(deleteMedia(editor, photo)).rejects.toEqual(code("conflicto"));
    expect(await exists(photo)).toBe(true);
  });

  it("no borra los archivos que son parte del sitio", async () => {
    const id = await asset();
    await getDb().update(mediaAsset).set({ storage: "repositorio" }).where(eq(mediaAsset.id, id));
    await expect(deleteMedia(editor, id)).rejects.toEqual(code("conflicto"));
    expect(await exists(id)).toBe(true);
  });

  it("solo el Editor puede eliminar", async () => {
    const id = await asset();
    await expect(deleteMedia(publisher, id)).rejects.toEqual(code("sin_permiso"));
    await expect(deleteMedia(editor, "no-es-un-id")).rejects.toEqual(code("no_encontrado"));
    expect(await exists(id)).toBe(true);
  });
});

describe("eliminar contenidos", () => {
  const revisions = async (id: string) =>
    getDb().select().from(contentRevision).where(eq(contentRevision.entryId, id));

  it("elimina también lo publicado, con sus versiones y direcciones anteriores", async () => {
    const photo = await asset();
    const { id, revisionId, data } = await published(project({ gallery: [{ assetId: photo, alt: "Foto" }] }));
    // Una dirección anterior, para comprobar que también se borra.
    await update(id, revisionId, { ...data, slug: `${data.slug}-nuevo` });
    await deleteEntry(publisher, "proyecto", id);
    expect(await row(id)).toBeUndefined();
    expect(await revisions(id)).toEqual([]);
    expect(await getDb().select().from(contentRedirect).where(eq(contentRedirect.entryId, id))).toEqual([]);
    // La foto queda en la biblioteca y, como ya nada la usa, se puede eliminar.
    await expect(deleteMedia(editor, photo)).resolves.toEqual({ name: "ficticio" });
    const [event] = await getDb()
      .select()
      .from(auditEvent)
      .where(and(eq(auditEvent.entityId, id), eq(auditEvent.action, "contenido.eliminado")));
    expect(event).toMatchObject({ actorId: publisher.userId, details: { versiones: 2, estaba: "publicado" } });
  });

  it("el administrador también puede eliminar, aunque no publique", async () => {
    const { actor: admin } = await signedIn(["administrador"]);
    const { id } = await createEntry(editor, "proyecto", project());
    await deleteEntry(admin, "proyecto", id);
    expect(await row(id)).toBeUndefined();
  });

  it("solo el Publicador, nunca una sección fija, y la base no deja borrar versiones por fuera", async () => {
    const { id } = await createEntry(editor, "proyecto", project());
    await expect(deleteEntry(editor, "proyecto", id)).rejects.toEqual(code("sin_permiso"));
    await expect(deleteEntry(publisher, "articulo", id)).rejects.toEqual(code("no_encontrado"));
    await expect(deleteEntry(publisher, "empresa", id)).rejects.toEqual(code("conflicto"));
    await expect(
      getDb().transaction(async (tx) => {
        await tx.execute(sql`select set_config('team_energy.borrado', 'si', true)`);
        await tx.delete(contentRevision).where(eq(contentRevision.entryId, id));
      }),
    ).rejects.toThrow();
    expect(await revisions(id)).toHaveLength(1);
  });
});
