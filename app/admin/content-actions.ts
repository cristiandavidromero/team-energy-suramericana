"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";

import type { Actor } from "@/lib/server/access";
import { toActionResult } from "@/lib/server/action";
import {
  createEntry,
  moveEntry,
  publishEntry,
  restoreRevision,
  returnToDraft,
  saveDraft,
  setEntryHidden,
  submitForReview,
} from "@/lib/server/content";
import { ServiceError } from "@/lib/server/errors";
import { setMediaArchived, updateMedia, type MediaDetails } from "@/lib/server/media";
import { contentTag } from "@/lib/server/site-content";
import { requireActor } from "@/lib/server/session";

// Cada servicio comprueba la sesión, el permiso y los datos. Aquí solo se lee
// quién hace la solicitud y se actualizan las páginas.

/** Cambios que solo se ven en el panel. */
async function change<T>(task: (actor: Actor) => Promise<T>) {
  return toActionResult(async () => {
    const result = await task(await requireActor(await headers()));
    revalidatePath("/admin", "layout");
    return result;
  });
}

/** Cambios que también se ven en el sitio: el próximo visitante recibe los datos nuevos. */
async function changeSite<T>(task: (actor: Actor) => Promise<T>) {
  return change(async (actor) => {
    const result = await task(actor);
    updateTag(contentTag("proyecto"));
    return result;
  });
}

export async function createProjectAction(data: unknown) {
  return change((actor) => createEntry(actor, "proyecto", data));
}

export async function saveProjectAction(id: string, baseRevisionId: string, data: unknown) {
  return change((actor) => saveDraft(actor, "proyecto", id, baseRevisionId, data));
}

export async function submitProjectAction(id: string, revisionId: string) {
  return change((actor) => submitForReview(actor, "proyecto", id, revisionId));
}

export async function returnProjectAction(id: string, revisionId: string) {
  return change((actor) => returnToDraft(actor, "proyecto", id, revisionId));
}

export async function publishProjectAction(id: string, revisionId: string) {
  return changeSite((actor) => publishEntry(actor, "proyecto", id, revisionId));
}

export async function hideProjectAction(id: string, hidden: boolean) {
  return changeSite((actor) => setEntryHidden(actor, "proyecto", id, hidden));
}

export async function restoreProjectAction(id: string, revisionId: string, baseRevisionId: string) {
  return change((actor) => restoreRevision(actor, "proyecto", id, revisionId, baseRevisionId));
}

export async function moveProjectAction(id: string, direction: "subir" | "bajar") {
  return changeSite((actor) => {
    if (direction !== "subir" && direction !== "bajar") {
      throw new ServiceError("datos_invalidos", "Elija subir o bajar.");
    }
    return moveEntry(actor, "proyecto", id, direction);
  });
}

export async function updateMediaAction(id: string, details: MediaDetails) {
  return change((actor) => updateMedia(actor, id, details));
}

export async function archiveMediaAction(id: string, archived: boolean) {
  return change((actor) => setMediaArchived(actor, id, archived));
}
