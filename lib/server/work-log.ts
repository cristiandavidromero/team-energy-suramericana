import "server-only";

import { and, asc, desc, eq } from "drizzle-orm";

import { authUser, workLog } from "@/db/schema";
import { workLogSchema, type WorkLogEntry, type WorkLogInput } from "@/lib/portal/work-log";

import type { Actor } from "./access";
import { recordAudit } from "./audit";
import { getDb } from "./db";
import { ServiceError } from "./errors";
import { authorizeManager, requireId } from "./private-projects";

// Bitácora de obra: solo el gestor asignado la ve y la cambia. El cliente no la ve.

export async function listWorkLog(actor: Actor, projectId: string) {
  return getDb().transaction(async (tx) => {
    const project = await authorizeManager(tx, actor, projectId);
    const rows = await tx
      .select({
        id: workLog.id,
        day: workLog.day,
        activity: workLog.activity,
        people: workLog.people,
        hoursPerPerson: workLog.hoursPerPerson,
        modules: workLog.modules,
        kwp: workLog.kwp,
        note: workLog.note,
        author: authUser.name,
      })
      .from(workLog)
      .leftJoin(authUser, eq(authUser.id, workLog.createdBy))
      .where(eq(workLog.projectId, project.id))
      .orderBy(desc(workLog.day), asc(workLog.createdAt));
    return { project: { id: project.id, name: project.name }, entries: rows satisfies WorkLogEntry[] };
  });
}

export async function addWorkLog(actor: Actor, projectId: string, input: WorkLogInput) {
  const data = workLogSchema.parse(input);
  return getDb().transaction(async (tx) => {
    const project = await authorizeManager(tx, actor, projectId);
    const [created] = await tx
      .insert(workLog)
      .values({ projectId: project.id, createdBy: actor.userId, ...data })
      .returning({ id: workLog.id });
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "proyecto_privado.bitacora_agregada",
      entityType: "proyecto_privado",
      entityId: project.id,
      details: { registro: created.id, dia: data.day },
    });
    return created;
  });
}

export async function deleteWorkLog(actor: Actor, projectId: string, entryId: string) {
  await getDb().transaction(async (tx) => {
    const project = await authorizeManager(tx, actor, projectId);
    const [removed] = await tx
      .delete(workLog)
      .where(and(eq(workLog.projectId, project.id), eq(workLog.id, requireId(entryId))))
      .returning({ id: workLog.id, day: workLog.day });
    if (!removed) throw new ServiceError("no_encontrado", "Ese registro ya no está en la bitácora.");
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "proyecto_privado.bitacora_eliminada",
      entityType: "proyecto_privado",
      entityId: project.id,
      details: { registro: removed.id, dia: removed.day },
    });
  });
}
