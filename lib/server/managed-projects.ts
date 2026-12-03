import "server-only";

import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";

import {
  authUser,
  clientProject,
  organization,
  projectAssignment,
  projectFile,
  projectFileAccess,
  projectRecord,
  projectStage,
} from "@/db/schema";
import { draftSchema, type AnyValues } from "@/lib/cms/fields";
import { recordKinds, type RecordKind } from "@/lib/portal/kinds";
import {
  getRecordType,
  PORTAL_SCHEMA_VERSION,
  projectInfoFields,
  projectIssues,
  recordIssues,
  recordTitle,
  sortRecords,
} from "@/lib/portal/record-types";
import { withAutoWeights } from "@/lib/portal/construction-template";
import { overallProgress, stagesSchema, totalWeight, type Stage } from "@/lib/portal/schedule";

import { authorize, type Actor } from "./access";
import { recordAudit } from "./audit";
import { getDb, type Executor } from "./db";
import { ServiceError } from "./errors";
import { removePrivateFile } from "./private-storage";
import {
  authorizeManager,
  buildClientView,
  notFound,
  parseRecord,
  readInfo,
  readRecord,
  readStages,
  requireId,
} from "./private-projects";

// Trabajo del gestor en los proyectos que tiene asignados. Cada función empieza
// con `authorizeManager`.

const changed = () =>
  new ServiceError(
    "conflicto",
    "Otra persona cambió estos datos. Copie lo que escribió, recargue la página y vuelva a intentarlo.",
  );

const firstIssue = (issues: { message: string }[], what: string) =>
  new ServiceError("datos_invalidos", `Falta completar ${what}. ${issues[0]?.message ?? ""}.`);

type Project = Awaited<ReturnType<typeof authorizeManager>>;

/** Los cambios sobre el mismo proyecto pasan de uno en uno. */
async function changeProject<T>(
  actor: Actor,
  projectId: string,
  change: (tx: Executor, project: Project) => Promise<T>,
) {
  return getDb().transaction(async (tx) => change(tx, await authorizeManager(tx, actor, projectId, { lock: true })));
}

function audit(
  tx: Executor,
  actor: Actor,
  projectId: string,
  action: string,
  // Solo identificadores y opciones: la auditoría no copia los datos del cliente.
  details: Record<string, unknown> = {},
) {
  return recordAudit(tx, {
    actorId: actor.userId,
    action: `proyecto_privado.${action}`,
    entityType: "proyecto_privado",
    entityId: projectId,
    details,
  });
}

/* ---------- Lectura ---------- */

export async function listManagedProjects(actor: Actor) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "proyectos_privados.gestionar");
    const rows = await tx
      .select({
        id: clientProject.id,
        name: clientProject.name,
        organization: organization.name,
        visibleAt: clientProject.visibleAt,
      })
      .from(clientProject)
      .innerJoin(organization, eq(organization.id, clientProject.organizationId))
      .innerJoin(
        projectAssignment,
        and(eq(projectAssignment.projectId, clientProject.id), eq(projectAssignment.userId, actor.userId)),
      )
      .orderBy(asc(organization.name), asc(clientProject.name), asc(clientProject.id));
    return rows.map(({ visibleAt, ...project }) => ({ ...project, visible: visibleAt !== null }));
  });
}

export async function getManagedProject(actor: Actor, projectId: string) {
  return getDb().transaction(async (tx) => {
    const project = await authorizeManager(tx, actor, projectId);
    const [owner] = await tx
      .select({ name: organization.name, suspendedAt: organization.suspendedAt })
      .from(organization)
      .where(eq(organization.id, project.organizationId));
    const stages = await readStages(tx, project.id);
    const records = await tx
      .select({ kind: projectRecord.kind, visibleAt: projectRecord.visibleAt })
      .from(projectRecord)
      .where(and(eq(projectRecord.projectId, project.id), isNull(projectRecord.archivedAt)));
    return {
      id: project.id,
      name: project.name,
      organization: owner.name,
      organizationSuspended: owner.suspendedAt !== null,
      version: project.version,
      info: readInfo(project),
      visible: project.visibleAt !== null,
      scheduleVisible: project.scheduleVisibleAt !== null,
      stages,
      progress: overallProgress(stages),
      /** Sin contar los archivados. */
      records: recordKinds.map((kind) => {
        const own = records.filter((record) => record.kind === kind);
        return { kind, total: own.length, visible: own.filter((record) => record.visibleAt !== null).length };
      }),
    };
  });
}

/** Nombre del proyecto y sus registros de un tipo, también los ocultos y archivados. */
export async function listManagedRecords(actor: Actor, projectId: string, kind: RecordKind) {
  return getDb().transaction(async (tx) => {
    const project = await authorizeManager(tx, actor, projectId);
    const rows = await tx
      .select()
      .from(projectRecord)
      .where(and(eq(projectRecord.projectId, project.id), eq(projectRecord.kind, kind)));
    const files = await tx
      .select({
        recordId: projectFile.recordId,
        number: projectFile.number,
        name: projectFile.name,
        contentType: projectFile.contentType,
        bytes: projectFile.bytes,
        createdAt: projectFile.createdAt,
        status: projectFile.status,
        visibleAt: projectFile.visibleAt,
      })
      .from(projectFile)
      .where(eq(projectFile.projectId, project.id));

    const records = rows.map((row) => {
      const data = readRecord(row);
      const own = files.filter((file) => file.recordId === row.id);
      return {
        id: row.id,
        kind: row.kind,
        data,
        title: recordTitle(row.kind, data),
        visible: row.visibleAt !== null,
        archived: row.archivedAt !== null,
        files: own.length,
        /** Última versión revisada, para la lista: tipo, tamaño y fecha. */
        latest: own
          .filter((file) => file.status === "disponible")
          .sort((a, b) => b.number - a.number)
          .map(({ name, contentType, bytes, createdAt }) => ({ name, contentType, bytes, createdAt }))[0],
        /** Está marcado como visible, pero el cliente no lo ve: le falta un archivo visible. */
        waitingForFile:
          row.visibleAt !== null &&
          getRecordType(row.kind).needsFile(data) &&
          !own.some((file) => file.visibleAt !== null),
      };
    });
    return { projectName: project.name, records: sortRecords(records) };
  });
}

export async function getManagedRecord(actor: Actor, projectId: string, recordId: string) {
  return getDb().transaction(async (tx) => {
    const project = await authorizeManager(tx, actor, projectId);
    const row = await findRecord(tx, project.id, recordId);
    const files = await tx
      .select({
        id: projectFile.id,
        number: projectFile.number,
        name: projectFile.name,
        contentType: projectFile.contentType,
        bytes: projectFile.bytes,
        status: projectFile.status,
        visibleAt: projectFile.visibleAt,
        createdAt: projectFile.createdAt,
        uploadedBy: authUser.name,
      })
      .from(projectFile)
      .innerJoin(authUser, eq(authUser.id, projectFile.uploadedBy))
      .where(and(eq(projectFile.projectId, project.id), eq(projectFile.recordId, row.id)))
      .orderBy(desc(projectFile.number));
    const deliveries = await tx
      .select({
        fileNumber: projectFile.number,
        occurredAt: projectFileAccess.occurredAt,
        userName: authUser.name,
      })
      .from(projectFileAccess)
      .innerJoin(
        projectFile,
        and(eq(projectFile.projectId, projectFileAccess.projectId), eq(projectFile.id, projectFileAccess.fileId)),
      )
      .leftJoin(authUser, eq(authUser.id, projectFileAccess.userId))
      .where(and(eq(projectFileAccess.projectId, project.id), eq(projectFile.recordId, row.id)))
      .orderBy(desc(projectFileAccess.id))
      .limit(20);

    const stages = await readStages(tx, project.id);
    const data = readRecord(row);
    return {
      id: row.id,
      kind: row.kind,
      projectName: project.name,
      version: row.version,
      data,
      title: recordTitle(row.kind, data),
      stageId: row.stageId ?? "",
      stages: stages.map(({ id, name }) => ({ id, name })),
      visible: row.visibleAt !== null,
      archived: row.archivedAt !== null,
      projectVisible: project.visibleAt !== null,
      files: files.map(({ visibleAt, contentType, ...file }) => ({
        ...file,
        visible: visibleAt !== null,
        image: contentType.startsWith("image/"),
      })),
      deliveries,
    };
  });
}

/** Lo mismo que verá el cliente, aunque el proyecto todavía esté oculto. */
export async function getManagerPreview(actor: Actor, projectId: string) {
  return getDb().transaction(async (tx) => buildClientView(tx, await authorizeManager(tx, actor, projectId)));
}

/* ---------- Proyecto y cronograma ---------- */

const projectName = z
  .string()
  .trim()
  .min(2, "Escriba el nombre del proyecto.")
  .max(120, "Use máximo 120 caracteres.");

type ProjectInput = { name: string; info: unknown };

export async function saveProject(actor: Actor, projectId: string, version: number, input: ProjectInput) {
  const name = projectName.parse(input.name);
  const info = draftSchema(projectInfoFields).parse(input.info);
  return changeProject(actor, projectId, async (tx, project) => {
    if (project.version !== version) throw changed();
    if (project.visibleAt) {
      // El cliente ya lo ve: no puede quedar incompleto.
      const issues = projectIssues(info);
      if (issues.length > 0) throw firstIssue(issues, "los datos, porque el cliente ya ve el proyecto");
    }
    const next = await touchProject(tx, project, { name, schemaVersion: PORTAL_SCHEMA_VERSION, data: info });
    await audit(tx, actor, project.id, "datos_guardados");
    return { version: next };
  });
}

/** Guarda cambios del proyecto y sube su versión. */
async function touchProject(
  tx: Executor,
  project: Project,
  values: Partial<
    Pick<typeof clientProject.$inferInsert, "name" | "schemaVersion" | "data">
  > = {},
) {
  const [row] = await tx
    .update(clientProject)
    .set({ ...values, version: sql`${clientProject.version} + 1`, updatedAt: sql`now()` })
    .where(eq(clientProject.id, project.id))
    .returning({ version: clientProject.version });
  return row.version;
}

export async function setProjectVisible(actor: Actor, projectId: string, visible: boolean) {
  await changeProject(actor, projectId, async (tx, project) => {
    if ((project.visibleAt !== null) === visible) return;
    if (visible) {
      const issues = projectIssues(readInfo(project));
      if (issues.length > 0) throw firstIssue(issues, "los datos del proyecto");
    }
    await tx
      .update(clientProject)
      .set({ visibleAt: visible ? sql`now()` : null, updatedAt: sql`now()` })
      .where(eq(clientProject.id, project.id));
    await audit(tx, actor, project.id, visible ? "mostrado" : "ocultado");
  });
}

/** Guarda todas las etapas. Las que ya no están en la lista se borran. */
export async function saveStages(actor: Actor, projectId: string, version: number, input: unknown) {
  // El peso no lo escribe nadie: cada fase conserva su peso y lo reparte entre sus actividades.
  const stages = withAutoWeights(stagesSchema.parse(input));
  return changeProject(actor, projectId, async (tx, project) => {
    if (project.version !== version) throw changed();
    // El cronograma siempre es visible: se guarda aunque los pesos no sumen 100 %;
    // el avance total solo aparece cuando suman 100 %.

    const current = await readStages(tx, project.id);
    const currentIds = new Set(current.map(({ id }) => id));
    // Un identificador de otro proyecto no está en esta lista.
    if (stages.some(({ id }) => id && !currentIds.has(id))) throw notFound();

    const kept = new Set(stages.map(({ id }) => id));
    for (const { id, name } of current.filter((stage) => !kept.has(stage.id))) {
      const [photo] = await tx
        .select({ id: projectRecord.id })
        .from(projectRecord)
        .where(and(eq(projectRecord.projectId, project.id), eq(projectRecord.stageId, id)))
        .limit(1);
      if (photo) {
        throw new ServiceError("conflicto", `Hay fotos en la etapa "${name}". Cámbielas de etapa antes de quitarla.`);
      }
      await tx.delete(projectStage).where(and(eq(projectStage.projectId, project.id), eq(projectStage.id, id)));
    }
    for (const [position, stage] of stages.entries()) {
      const values = { position, ...stageValues(stage) };
      if (stage.id) {
        await tx
          .update(projectStage)
          .set(values)
          .where(and(eq(projectStage.projectId, project.id), eq(projectStage.id, stage.id)));
      } else {
        await tx.insert(projectStage).values({ projectId: project.id, ...values });
      }
    }

    const next = await touchProject(tx, project);
    await audit(tx, actor, project.id, "etapas_guardadas", {
      pesos: totalWeight(stages),
      avance: overallProgress(stages) ?? null,
    });
    return { version: next, stages: await readStages(tx, project.id) };
  });
}

function stageValues({ name, phase, responsible, weight, progress, ...dates }: Stage) {
  return {
    name,
    phase,
    responsible,
    weight,
    progress,
    plannedStart: dates.plannedStart || null,
    plannedEnd: dates.plannedEnd || null,
    actualStart: dates.actualStart || null,
    actualEnd: dates.actualEnd || null,
  };
}

export async function setScheduleVisible(actor: Actor, projectId: string, visible: boolean) {
  await changeProject(actor, projectId, async (tx, project) => {
    if ((project.scheduleVisibleAt !== null) === visible) return;
    await tx
      .update(clientProject)
      .set({ scheduleVisibleAt: visible ? sql`now()` : null, updatedAt: sql`now()` })
      .where(eq(clientProject.id, project.id));
    await audit(tx, actor, project.id, visible ? "cronograma_mostrado" : "cronograma_ocultado");
  });
}

/* ---------- Registros ---------- */

/** Busca el registro solo dentro del proyecto ya autorizado. */
export async function findRecord(tx: Executor, projectId: string, recordId: string) {
  const [row] = await tx
    .select()
    .from(projectRecord)
    .where(and(eq(projectRecord.id, requireId(recordId)), eq(projectRecord.projectId, projectId)));
  if (!row) throw notFound();
  return row;
}

type RecordInput = { data: unknown; stageId: string };

/** La etapa es solo para las fotos y debe ser del mismo proyecto. La base también lo exige. */
async function checkStage(tx: Executor, projectId: string, kind: RecordKind, stageId: string) {
  if (!stageId) return null;
  if (kind !== "foto") throw new ServiceError("datos_invalidos", "Solo las fotos tienen etapa.");
  const [stage] = await tx
    .select({ id: projectStage.id })
    .from(projectStage)
    .where(and(eq(projectStage.id, requireId(stageId)), eq(projectStage.projectId, projectId)));
  if (!stage) throw notFound();
  return stage.id;
}

export async function createRecord(actor: Actor, projectId: string, kind: RecordKind, input: RecordInput) {
  const data: AnyValues = parseRecord(kind, input.data);
  // Se muestra desde que se crea: debe estar completo.
  if (getRecordType(kind).alwaysVisible) {
    const issues = recordIssues(kind, data);
    if (issues.length > 0) throw firstIssue(issues, "los datos");
  }
  return changeProject(actor, projectId, async (tx, project) => {
    const stageId = await checkStage(tx, project.id, kind, input.stageId);
    const [created] = await tx
      .insert(projectRecord)
      .values({
        projectId: project.id,
        kind,
        schemaVersion: PORTAL_SCHEMA_VERSION,
        data,
        stageId,
        // El cliente lo ve siempre, desde que se crea.
        visibleAt: getRecordType(kind).alwaysVisible ? sql`now()` : null,
      })
      .returning({ id: projectRecord.id });
    await audit(tx, actor, project.id, "registro_creado", { registro: created.id, tipo: kind });
    return created;
  });
}

export async function saveRecord(
  actor: Actor,
  projectId: string,
  recordId: string,
  version: number,
  input: RecordInput,
) {
  return changeProject(actor, projectId, async (tx, project) => {
    const row = await findRecord(tx, project.id, recordId);
    if (row.version !== version) throw changed();
    const data = parseRecord(row.kind, input.data);
    if (row.visibleAt) {
      const issues = recordIssues(row.kind, data);
      if (issues.length > 0) throw firstIssue(issues, "los datos, porque el cliente ya los ve");
    }
    const stageId = await checkStage(tx, project.id, row.kind, input.stageId);
    const [saved] = await tx
      .update(projectRecord)
      .set({
        schemaVersion: PORTAL_SCHEMA_VERSION,
        data,
        stageId,
        version: sql`${projectRecord.version} + 1`,
        updatedAt: sql`now()`,
      })
      .where(and(eq(projectRecord.id, row.id), eq(projectRecord.projectId, project.id)))
      .returning({ version: projectRecord.version });
    await audit(tx, actor, project.id, "registro_guardado", { registro: row.id, tipo: row.kind });
    return { version: saved.version };
  });
}

export async function setRecordVisible(actor: Actor, projectId: string, recordId: string, visible: boolean) {
  await changeProject(actor, projectId, async (tx, project) => {
    const row = await findRecord(tx, project.id, recordId);
    if ((row.visibleAt !== null) === visible) return;
    if (!visible && getRecordType(row.kind).alwaysVisible) {
      throw new ServiceError("conflicto", "Todo lo del proyecto se muestra siempre al cliente. Si ya no debe verlo, archívelo.");
    }
    if (visible) {
      if (row.archivedAt) throw new ServiceError("conflicto", "Está archivado. Primero reactívelo.");
      const data = readRecord(row);
      const issues = recordIssues(row.kind, data);
      if (issues.length > 0) throw firstIssue(issues, "los datos");
      if (getRecordType(row.kind).needsFile(data)) {
        const [file] = await tx
          .select({ id: projectFile.id })
          .from(projectFile)
          .where(
            and(
              eq(projectFile.projectId, project.id),
              eq(projectFile.recordId, row.id),
              sql`${projectFile.visibleAt} is not null`,
            ),
          )
          .limit(1);
        if (!file) throw new ServiceError("datos_invalidos", "Primero suba un archivo y márquelo como visible.");
      }
    }
    await tx
      .update(projectRecord)
      .set({ visibleAt: visible ? sql`now()` : null, updatedAt: sql`now()` })
      .where(and(eq(projectRecord.id, row.id), eq(projectRecord.projectId, project.id)));
    await audit(tx, actor, project.id, visible ? "registro_mostrado" : "registro_ocultado", {
      registro: row.id,
      tipo: row.kind,
    });
  });
}

/**
 * Elimina un registro con todas las versiones de sus archivos. No se puede
 * deshacer. La auditoría conserva que existió, sin copiar sus datos.
 */
export async function deleteRecord(actor: Actor, projectId: string, recordId: string) {
  const files = await changeProject(actor, projectId, async (tx, project) => {
    const row = await findRecord(tx, project.id, recordId);
    const { rows } = await tx.execute<{ file_storage: "local" | "blob"; file_key: string }>(
      sql`select file_storage, file_key from delete_project_record(${project.id}, ${row.id})`,
    );
    await audit(tx, actor, project.id, "registro_eliminado", { registro: row.id, tipo: row.kind, archivos: rows.length });
    return rows;
  });
  // Después de confirmar: si algo falla aquí, el registro ya no existe y el archivo queda sin uso.
  const results = await Promise.allSettled(files.map((file) => removePrivateFile(file.file_storage, file.file_key)));
  const failed = results.filter((result) => result.status === "rejected").length;
  if (failed > 0) console.error(`No se pudieron borrar ${failed} archivos del registro eliminado.`);
}

/** Archivar también lo oculta. Al reactivarlo, se muestra otra vez si su tipo se ve siempre. */
export async function setRecordArchived(actor: Actor, projectId: string, recordId: string, archived: boolean) {
  await changeProject(actor, projectId, async (tx, project) => {
    const row = await findRecord(tx, project.id, recordId);
    if ((row.archivedAt !== null) === archived) return;
    await tx
      .update(projectRecord)
      .set({
        archivedAt: archived ? sql`now()` : null,
        visibleAt: !archived && getRecordType(row.kind).alwaysVisible ? sql`now()` : null,
        updatedAt: sql`now()`,
      })
      .where(and(eq(projectRecord.id, row.id), eq(projectRecord.projectId, project.id)));
    await audit(tx, actor, project.id, archived ? "registro_archivado" : "registro_reactivado", {
      registro: row.id,
      tipo: row.kind,
    });
  });
}
