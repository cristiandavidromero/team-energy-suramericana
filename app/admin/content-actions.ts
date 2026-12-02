"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";

import { isContentType, type ContentType } from "@/lib/cms/type-names";
import type { Actor } from "@/lib/server/access";
import { toActionResult } from "@/lib/server/action";
import {
  createEntry,
  deleteEntry,
  moveEntry,
  publishEntry,
  restoreRevision,
  returnToDraft,
  saveDraft,
  setEntryHidden,
  submitForReview,
} from "@/lib/server/content";
import { ServiceError } from "@/lib/server/errors";
import { deleteMedia, setMediaArchived, updateMedia, type MediaDetails } from "@/lib/server/media";
import { requireActor } from "@/lib/server/session";
import { contentTag } from "@/lib/server/site-content";

// Cada servicio comprueba la sesión, el permiso y los datos. Aquí solo se lee
// quién hace la solicitud y se actualizan las páginas. Los argumentos llegan
// del navegador: el tipo se comprueba antes de usarlo.

/** Cambios que solo se ven en el panel. */
async function change<T>(task: (actor: Actor) => Promise<T>) {
  return toActionResult(async () => {
    const result = await task(await requireActor(await headers()));
    revalidatePath("/admin", "layout");
    return result;
  });
}

async function changeContent<T>(type: ContentType, task: (actor: Actor, type: ContentType) => Promise<T>) {
  return change((actor) => {
    if (!isContentType(type)) throw new ServiceError("no_encontrado", "El contenido no existe.");
    return task(actor, type);
  });
}

/** Cambios que también se ven en el sitio: el próximo visitante recibe los datos nuevos. */
async function changeSite<T>(type: ContentType, task: (actor: Actor, type: ContentType) => Promise<T>) {
  return changeContent(type, async (actor, checked) => {
    const result = await task(actor, checked);
    updateTag(contentTag(checked));
    return result;
  });
}

export async function createEntryAction(type: ContentType, data: unknown) {
  return changeContent(type, (actor, checked) => createEntry(actor, checked, data));
}

export async function saveEntryAction(type: ContentType, id: string, baseRevisionId: string, data: unknown) {
  return changeContent(type, (actor, checked) => saveDraft(actor, checked, id, baseRevisionId, data));
}

export async function submitEntryAction(type: ContentType, id: string, revisionId: string) {
  return changeContent(type, (actor, checked) => submitForReview(actor, checked, id, revisionId));
}

export async function returnEntryAction(type: ContentType, id: string, revisionId: string) {
  return changeContent(type, (actor, checked) => returnToDraft(actor, checked, id, revisionId));
}

export async function publishEntryAction(type: ContentType, id: string, revisionId: string) {
  return changeSite(type, (actor, checked) => publishEntry(actor, checked, id, revisionId));
}

export async function hideEntryAction(type: ContentType, id: string, hidden: boolean) {
  return changeSite(type, (actor, checked) => setEntryHidden(actor, checked, id, hidden));
}

export async function deleteEntryAction(type: ContentType, id: string) {
  return changeSite(type, (actor, checked) => deleteEntry(actor, checked, id));
}

export async function restoreEntryAction(type: ContentType, id: string, revisionId: string, baseRevisionId: string) {
  return changeContent(type, (actor, checked) => restoreRevision(actor, checked, id, revisionId, baseRevisionId));
}

export async function moveEntryAction(type: ContentType, id: string, direction: "subir" | "bajar") {
  return changeSite(type, (actor, checked) => {
    if (direction !== "subir" && direction !== "bajar") {
      throw new ServiceError("datos_invalidos", "Elija subir o bajar.");
    }
    return moveEntry(actor, checked, id, direction);
  });
}

export async function updateMediaAction(id: string, details: MediaDetails) {
  return change((actor) => updateMedia(actor, id, details));
}

export async function archiveMediaAction(id: string, archived: boolean) {
  return change((actor) => setMediaArchived(actor, id, archived));
}

export async function deleteMediaAction(id: string) {
  return change((actor) => deleteMedia(actor, id));
}
