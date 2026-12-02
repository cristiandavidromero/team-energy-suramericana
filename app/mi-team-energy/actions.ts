"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import type { Actor } from "@/lib/server/access";
import { toActionResult } from "@/lib/server/action";
import { requireActor } from "@/lib/server/session";
import { createCase, replyAsClient } from "@/lib/server/support";

// Acciones del cliente. Cada servicio comprueba la sesión, la empresa y el proyecto.

async function change<T>(task: (actor: Actor) => Promise<T>) {
  return toActionResult(async () => {
    const result = await task(await requireActor(await headers()));
    revalidatePath("/mi-team-energy", "layout");
    return result;
  });
}

export async function createCaseAction(projectId: string, input: { title: string; category: string; body: string }) {
  return change((actor) => createCase(actor, projectId, input));
}

export async function replyCaseAction(projectId: string, caseId: string, body: string) {
  return change((actor) => replyAsClient(actor, projectId, caseId, body));
}
