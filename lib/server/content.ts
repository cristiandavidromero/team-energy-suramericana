import "server-only";

import { isDeepStrictEqual } from "node:util";

import { and, asc, count, desc, eq, inArray, isNotNull, max, ne, sql } from "drizzle-orm";
import { z } from "zod";

import {
  authUser,
  contentEntry,
  contentRedirect,
  contentRevision,
  contentRevisionMedia,
  mediaAsset,
} from "@/db/schema";
import {
  contentDefinitions,
  readRevisionData,
  type ContentData,
  type ContentType,
} from "@/lib/cms/definitions";
import { isSingleType } from "@/lib/cms/type-names";
import type { Permission } from "@/lib/roles";

import { authorize, type Actor } from "./access";
import { recordAudit } from "./audit";
import { getDb, type Executor } from "./db";
import { ServiceError } from "./errors";

type Entry = typeof contentEntry.$inferSelect;
type Revision = typeof contentRevision.$inferSelect;

/** Número fijo que identifica este bloqueo en PostgreSQL (ver user-lock.ts). */
export const CONTENT_LOCK = 730_002;

const notFound = () => new ServiceError("no_encontrado", "El contenido no existe.");
const changed = () =>
  new ServiceError(
    "conflicto",
    "Otra persona cambió este contenido. Copie lo que escribió, recargue la página y vuelva a intentarlo.",
  );

/** Las secciones fijas siempre existen una sola vez y en el mismo lugar. */
function requireCollection(type: ContentType) {
  if (isSingleType(type)) {
    throw new ServiceError("conflicto", "Esta sección es fija: solo se puede editar, publicar y restaurar.");
  }
}

function requireId(value: string) {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw notFound();
  return id.data;
}

/* ---------- Estado ---------- */

export type EntryState = {
  /** Qué ve el público. */
  visibility: "sin_publicar" | "publicado" | "oculto";
  /** Qué pasa con la última revisión guardada. */
  draft: "sin_cambios" | "borrador" | "en_revision";
};

export function entryState(
  entry: Pick<Entry, "draftRevisionId" | "submittedRevisionId" | "publishedRevisionId" | "hiddenAt">,
): EntryState {
  return {
    visibility: !entry.publishedRevisionId ? "sin_publicar" : entry.hiddenAt ? "oculto" : "publicado",
    draft:
      entry.draftRevisionId === entry.publishedRevisionId
        ? "sin_cambios"
        : entry.draftRevisionId === entry.submittedRevisionId
          ? "en_revision"
          : "borrador",
  };
}

/* ---------- Lectura para el panel ---------- */

export async function listEntries<K extends ContentType>(actor: Actor, type: K) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "contenido.ver");
    const rows = await tx
      .select({ entry: contentEntry, revision: contentRevision })
      .from(contentEntry)
      .innerJoin(contentRevision, eq(contentRevision.id, contentEntry.draftRevisionId))
      .where(eq(contentEntry.type, type))
      .orderBy(asc(contentEntry.position), asc(contentEntry.id));

    return rows.map(({ entry, revision }) => ({
      id: entry.id,
      slug: entry.slug,
      title: contentDefinitions[type].title(readRevisionData(type, revision)),
      updatedAt: entry.updatedAt,
      ...entryState(entry),
    }));
  });
}

/** Cuántos contenidos de cada tipo están en revisión. */
export async function countPending(actor: Actor) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "contenido.ver");
    const rows = await tx
      .select({ type: contentEntry.type, total: count() })
      .from(contentEntry)
      .where(isNotNull(contentEntry.submittedRevisionId))
      .groupBy(contentEntry.type);
    return new Map(rows.map((row) => [row.type, row.total]));
  });
}

export async function getEntry<K extends ContentType>(actor: Actor, type: K, entryId: string) {
  const id = requireId(entryId);
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "contenido.ver");
    const [row] = await tx
      .select({ entry: contentEntry, revision: contentRevision })
      .from(contentEntry)
      .innerJoin(contentRevision, eq(contentRevision.id, contentEntry.draftRevisionId))
      .where(and(eq(contentEntry.id, id), eq(contentEntry.type, type)));
    if (!row) throw notFound();

    const history = await tx
      .select({
        id: contentRevision.id,
        number: contentRevision.number,
        authorName: authUser.name,
        restoredFrom: contentRevision.restoredFrom,
        createdAt: contentRevision.createdAt,
      })
      .from(contentRevision)
      .leftJoin(authUser, eq(authUser.id, contentRevision.authorId))
      .where(eq(contentRevision.entryId, id))
      .orderBy(desc(contentRevision.number));

    return {
      id,
      slug: row.entry.slug,
      revisionId: row.revision.id,
      revisionNumber: row.revision.number,
      publishedRevisionId: row.entry.publishedRevisionId,
      data: readRevisionData(type, row.revision),
      history,
      ...entryState(row.entry),
    };
  });
}

/** Una revisión para la vista previa. Puede ser el borrador o una anterior. */
export async function getRevisionForPreview<K extends ContentType>(
  actor: Actor,
  type: K,
  entryId: string,
  revisionId: string,
) {
  const [id, revision] = [requireId(entryId), requireId(revisionId)];
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "contenido.ver");
    const [row] = await tx
      .select({ revision: contentRevision })
      .from(contentRevision)
      .innerJoin(contentEntry, eq(contentEntry.id, contentRevision.entryId))
      .where(
        and(eq(contentRevision.id, revision), eq(contentRevision.entryId, id), eq(contentEntry.type, type)),
      );
    if (!row) throw notFound();
    return { number: row.revision.number, data: readRevisionData(type, row.revision) };
  });
}

/* ---------- Cambios ---------- */

/** Permiso y contenido bloqueado: los cambios sobre el mismo contenido pasan de uno en uno. */
async function changeEntry<T>(
  actor: Actor,
  type: ContentType,
  entryId: string,
  permission: Permission,
  change: (tx: Executor, entry: Entry) => Promise<T>,
) {
  const id = requireId(entryId);
  return getDb().transaction(async (tx) => {
    // Evita que dos contenidos tomen a la vez la misma dirección o el mismo lugar.
    await tx.execute(sql`select pg_advisory_xact_lock(${CONTENT_LOCK})`);
    await authorize(tx, actor, permission);
    const [entry] = await tx
      .select()
      .from(contentEntry)
      .where(and(eq(contentEntry.id, id), eq(contentEntry.type, type)))
      .for("update");
    if (!entry) throw notFound();
    return change(tx, entry);
  });
}

async function findRevision(tx: Executor, entry: Entry, revisionId: string): Promise<Revision> {
  const [revision] = await tx
    .select()
    .from(contentRevision)
    .where(and(eq(contentRevision.id, requireId(revisionId)), eq(contentRevision.entryId, entry.id)));
  if (!revision) throw notFound();
  return revision;
}

/** Las fotos y los videos deben existir y ser del tipo correcto. */
async function checkAssets<K extends ContentType>(
  tx: Executor,
  type: K,
  data: ContentData[K],
  entryId: string | undefined,
  { allowArchived = false } = {},
) {
  const wanted = contentDefinitions[type].assets(data);
  const ids = [...wanted.imagen, ...wanted.video];
  if (ids.length === 0) return ids;

  const found = new Map(
    (
      await tx
        .select({ id: mediaAsset.id, kind: mediaAsset.kind, archivedAt: mediaAsset.archivedAt })
        .from(mediaAsset)
        .where(inArray(mediaAsset.id, ids))
        .for("share")
    ).map((asset) => [asset.id, asset]),
  );
  for (const kind of ["imagen", "video"] as const) {
    for (const id of wanted[kind]) {
      if (found.get(id)?.kind !== kind) {
        throw new ServiceError("datos_invalidos", "Una foto o un video ya no está en la biblioteca.");
      }
    }
  }

  const archived = ids.filter((id) => found.get(id)?.archivedAt);
  if (archived.length > 0 && !allowArchived) {
    // Un archivo archivado se puede conservar donde ya se usaba, pero no agregar en otro contenido.
    const used = entryId
      ? await tx
          .selectDistinct({ id: contentRevisionMedia.assetId })
          .from(contentRevisionMedia)
          .innerJoin(contentRevision, eq(contentRevision.id, contentRevisionMedia.revisionId))
          .where(and(eq(contentRevision.entryId, entryId), inArray(contentRevisionMedia.assetId, archived)))
      : [];
    if (used.length < archived.length) {
      throw new ServiceError("datos_invalidos", "Una foto o un video está archivado. Elija otro.");
    }
  }
  return ids;
}

type NewRevision<K extends ContentType> = {
  type: K;
  entryId: string;
  data: ContentData[K];
  authorId: string | null;
  restoredFrom?: number;
  assetIds: string[];
};

export async function insertRevision<K extends ContentType>(tx: Executor, input: NewRevision<K>) {
  const { type, entryId, data, authorId, restoredFrom, assetIds } = input;
  const [last] = await tx
    .select({ number: max(contentRevision.number) })
    .from(contentRevision)
    .where(eq(contentRevision.entryId, entryId));
  const [revision] = await tx
    .insert(contentRevision)
    .values({
      entryId,
      number: (last.number ?? 0) + 1,
      schemaVersion: contentDefinitions[type].schemaVersion,
      data,
      authorId,
      restoredFrom,
    })
    .returning();
  if (assetIds.length > 0) {
    await tx.insert(contentRevisionMedia).values(assetIds.map((assetId) => ({ revisionId: revision.id, assetId })));
  }
  return revision;
}

/** Crea un contenido al final de la lista, como borrador. */
export async function createEntry<K extends ContentType>(actor: Actor, type: K, input: unknown) {
  requireCollection(type);
  const data = contentDefinitions[type].draft.parse(input);
  return getDb().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${CONTENT_LOCK})`);
    await authorize(tx, actor, "contenido.editar");
    const assetIds = await checkAssets(tx, type, data, undefined);
    const [last] = await tx
      .select({ position: max(contentEntry.position) })
      .from(contentEntry)
      .where(eq(contentEntry.type, type));
    const [entry] = await tx
      .insert(contentEntry)
      .values({ type, position: (last.position ?? 0) + 1 })
      .returning({ id: contentEntry.id });
    const revision = await insertRevision(tx, { type, entryId: entry.id, data, authorId: actor.userId, assetIds });
    await tx.update(contentEntry).set({ draftRevisionId: revision.id }).where(eq(contentEntry.id, entry.id));
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "contenido.creado",
      entityType: type,
      entityId: entry.id,
      details: { titulo: contentDefinitions[type].title(data) },
    });
    return { id: entry.id, revisionId: revision.id };
  });
}

/**
 * Guarda una revisión nueva. `baseRevisionId` es la que la persona tenía
 * abierta: si ya no es la última, no se guarda, para no perder el cambio de otra persona.
 */
export async function saveDraft<K extends ContentType>(
  actor: Actor,
  type: K,
  entryId: string,
  baseRevisionId: string,
  input: unknown,
) {
  const data = contentDefinitions[type].draft.parse(input);
  return changeEntry(actor, type, entryId, "contenido.editar", async (tx, entry) => {
    if (entry.draftRevisionId !== baseRevisionId) throw changed();
    const current = await findRevision(tx, entry, baseRevisionId);
    if (isDeepStrictEqual(readRevisionData(type, current), data)) {
      return { revisionId: current.id, revisionNumber: current.number };
    }

    const assetIds = await checkAssets(tx, type, data, entry.id);
    const revision = await insertRevision(tx, { type, entryId: entry.id, data, authorId: actor.userId, assetIds });
    await tx
      .update(contentEntry)
      // Lo que se envió a revisión ya no es lo último.
      .set({ draftRevisionId: revision.id, submittedRevisionId: null, updatedAt: sql`now()` })
      .where(eq(contentEntry.id, entry.id));
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "contenido.guardado",
      entityType: type,
      entityId: entry.id,
      details: { revision: revision.number },
    });
    return { revisionId: revision.id, revisionNumber: revision.number };
  });
}

function parseForPublish<K extends ContentType>(type: K, revision: Revision): ContentData[K] {
  return contentDefinitions[type].publish.parse(readRevisionData(type, revision));
}

function slugOf<K extends ContentType>(type: K, data: ContentData[K], entryId: string) {
  return contentDefinitions[type].slug(data, entryId);
}

/** La dirección no puede ser de otro contenido, ni siquiera una que usó antes. */
async function checkSlug(tx: Executor, entry: Entry, slug: string) {
  const [taken] = await tx
    .select({ id: contentEntry.id })
    .from(contentEntry)
    .where(and(eq(contentEntry.type, entry.type), eq(contentEntry.slug, slug), ne(contentEntry.id, entry.id)));
  const [redirected] = await tx
    .select({ id: contentRedirect.entryId })
    .from(contentRedirect)
    .where(
      and(
        eq(contentRedirect.type, entry.type),
        eq(contentRedirect.slug, slug),
        ne(contentRedirect.entryId, entry.id),
      ),
    );
  if (taken || redirected) {
    throw new ServiceError("conflicto", "Otro contenido usa o usó esa dirección. Escriba una diferente.");
  }
}

/** Envía la última revisión para que un publicador la revise. Debe estar completa. */
export async function submitForReview(actor: Actor, type: ContentType, entryId: string, revisionId: string) {
  await changeEntry(actor, type, entryId, "contenido.editar", async (tx, entry) => {
    if (entry.draftRevisionId !== revisionId) throw changed();
    if (entry.publishedRevisionId === revisionId) {
      throw new ServiceError("conflicto", "Esta revisión ya está publicada.");
    }
    if (entry.submittedRevisionId === revisionId) return;

    const revision = await findRevision(tx, entry, revisionId);
    const data = parseForPublish(type, revision);
    await checkSlug(tx, entry, slugOf(type, data, entry.id));
    await tx
      .update(contentEntry)
      .set({ submittedRevisionId: revisionId, updatedAt: sql`now()` })
      .where(eq(contentEntry.id, entry.id));
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "contenido.enviado_a_revision",
      entityType: type,
      entityId: entry.id,
      details: { revision: revision.number },
    });
  });
}

/** Devuelve a borrador lo que se envió a revisión. */
export async function returnToDraft(actor: Actor, type: ContentType, entryId: string, revisionId: string) {
  await changeEntry(actor, type, entryId, "contenido.publicar", async (tx, entry) => {
    if (entry.submittedRevisionId !== revisionId) throw changed();
    const revision = await findRevision(tx, entry, revisionId);
    await tx
      .update(contentEntry)
      .set({ submittedRevisionId: null, updatedAt: sql`now()` })
      .where(eq(contentEntry.id, entry.id));
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "contenido.devuelto",
      entityType: type,
      entityId: entry.id,
      details: { revision: revision.number },
    });
  });
}

/** Publica exactamente la revisión que se envió y que el publicador tenía abierta. */
export async function publishEntry(actor: Actor, type: ContentType, entryId: string, revisionId: string) {
  return changeEntry(actor, type, entryId, "contenido.publicar", async (tx, entry) => {
    if (entry.submittedRevisionId !== revisionId || entry.draftRevisionId !== revisionId) throw changed();

    const revision = await findRevision(tx, entry, revisionId);
    const slug = slugOf(type, parseForPublish(type, revision), entry.id);
    await checkSlug(tx, entry, slug);

    // Si el contenido vuelve a una dirección anterior, deja de redirigir desde ella.
    await tx
      .delete(contentRedirect)
      .where(and(eq(contentRedirect.type, type), eq(contentRedirect.slug, slug)));
    if (entry.slug && entry.slug !== slug) {
      await tx.insert(contentRedirect).values({ type, slug: entry.slug, entryId: entry.id });
    }
    await tx
      .update(contentEntry)
      .set({
        slug,
        publishedRevisionId: revisionId,
        publishedAt: sql`now()`,
        submittedRevisionId: null,
        updatedAt: sql`now()`,
      })
      .where(eq(contentEntry.id, entry.id));
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "contenido.publicado",
      entityType: type,
      entityId: entry.id,
      details: {
        revision: revision.number,
        ...(entry.slug !== slug ? { direccionAnterior: entry.slug, direccion: slug } : {}),
      },
    });
    return { slug, previousSlug: entry.slug };
  });
}

/** Oculta del sitio un contenido publicado, o lo vuelve a mostrar. No borra nada. */
export async function setEntryHidden(actor: Actor, type: ContentType, entryId: string, hidden: boolean) {
  requireCollection(type);
  await changeEntry(actor, type, entryId, "contenido.publicar", async (tx, entry) => {
    if (!entry.publishedRevisionId) {
      throw new ServiceError("conflicto", "Este contenido todavía no se ha publicado.");
    }
    if (Boolean(entry.hiddenAt) === hidden) return;
    await tx
      .update(contentEntry)
      .set({ hiddenAt: hidden ? sql`now()` : null, updatedAt: sql`now()` })
      .where(eq(contentEntry.id, entry.id));
    await recordAudit(tx, {
      actorId: actor.userId,
      action: hidden ? "contenido.ocultado" : "contenido.mostrado",
      entityType: type,
      entityId: entry.id,
    });
  });
}

/**
 * Elimina para siempre un contenido de una colección, con todas sus versiones.
 * Solo si el público no lo ve: nunca publicado, u ocultado antes. Sus fotos y
 * videos quedan en la biblioteca, donde se pueden eliminar si nada más los usa.
 */
export async function deleteEntry(actor: Actor, type: ContentType, entryId: string) {
  requireCollection(type);
  await changeEntry(actor, type, entryId, "contenido.publicar", async (tx, entry) => {
    if (entryState(entry).visibility === "publicado") {
      throw new ServiceError("conflicto", "El público lo está viendo. Primero ocúltelo del sitio.");
    }
    const [{ revisions }] = await tx
      .select({ revisions: count() })
      .from(contentRevision)
      .where(eq(contentRevision.entryId, entry.id));
    await tx.execute(sql`select delete_content_entry(${entry.id})`);
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "contenido.eliminado",
      entityType: type,
      entityId: entry.id,
      details: { direccion: entry.slug, versiones: revisions },
    });
  });
}

/**
 * Crea un borrador nuevo con los datos de una revisión anterior. No borra las
 * demás ni cambia el sitio: para publicarlo hay que enviarlo a revisión.
 */
export async function restoreRevision(
  actor: Actor,
  type: ContentType,
  entryId: string,
  revisionId: string,
  baseRevisionId: string,
) {
  return changeEntry(actor, type, entryId, "contenido.publicar", async (tx, entry) => {
    if (entry.draftRevisionId !== baseRevisionId) throw changed();
    if (revisionId === baseRevisionId) {
      throw new ServiceError("conflicto", "Esa ya es la última revisión.");
    }
    const source = await findRevision(tx, entry, revisionId);
    const data = readRevisionData(type, source);
    const assetIds = await checkAssets(tx, type, data, entry.id, { allowArchived: true });
    const revision = await insertRevision(tx, {
      type,
      entryId: entry.id,
      data,
      authorId: actor.userId,
      restoredFrom: source.number,
      assetIds,
    });
    await tx
      .update(contentEntry)
      .set({ draftRevisionId: revision.id, submittedRevisionId: null, updatedAt: sql`now()` })
      .where(eq(contentEntry.id, entry.id));
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "contenido.restaurado",
      entityType: type,
      entityId: entry.id,
      details: { desde: source.number, revision: revision.number },
    });
    return { revisionId: revision.id };
  });
}

/** Sube o baja un lugar en la lista. Cambia el orden del sitio de inmediato. */
export async function moveEntry(
  actor: Actor,
  type: ContentType,
  entryId: string,
  direction: "subir" | "bajar",
) {
  requireCollection(type);
  await changeEntry(actor, type, entryId, "contenido.publicar", async (tx, entry) => {
    const order = (
      await tx
        .select({ id: contentEntry.id })
        .from(contentEntry)
        .where(eq(contentEntry.type, type))
        .orderBy(asc(contentEntry.position), asc(contentEntry.id))
    ).map((row) => row.id);
    const from = order.indexOf(entry.id);
    const to = direction === "subir" ? from - 1 : from + 1;
    if (to < 0 || to >= order.length) return;

    [order[from], order[to]] = [order[to], order[from]];
    for (const [i, id] of order.entries()) {
      await tx.update(contentEntry).set({ position: i + 1 }).where(eq(contentEntry.id, id));
    }
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "contenido.reordenado",
      entityType: type,
      entityId: entry.id,
      details: { de: from + 1, a: to + 1 },
    });
  });
}
