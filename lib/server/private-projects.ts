import "server-only";

import { and, asc, desc, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { z } from "zod";

import {
  clientProject,
  organization,
  organizationMember,
  projectAssignment,
  projectFile,
  projectRecord,
  projectStage,
} from "@/db/schema";
import { draftSchema, type AnyValues, type Fields } from "@/lib/cms/fields";
import type { RecordKind } from "@/lib/portal/kinds";
import {
  getRecordType,
  PORTAL_SCHEMA_VERSION,
  projectInfoFields,
  sortRecords,
  type ProjectInfo,
} from "@/lib/portal/record-types";
import { todayInBogota } from "@/lib/portal/format-day";
import { overallProgress, responsibles, type Responsible, type Stage } from "@/lib/portal/schedule";

import { authorize, authorizePortal, type Actor } from "./access";
import type { Executor } from "./db";
import { ServiceError } from "./errors";

// Las dos únicas puertas a los datos de un proyecto privado. Todos los demás
// servicios del portal empiezan con una de ellas:
//   - authorizeManager: equipo, solo si está asignado al proyecto.
//   - authorizeClient: cliente, solo si el proyecto es de su empresa y es visible.
// Cuando no hay acceso, la respuesta es igual que si el dato no existiera.

export const notFound = () => new ServiceError("no_encontrado", "No encontramos lo que busca.");

/** Proyecto ajeno o inexistente: para la persona es lo mismo, pero cuenta para las alertas. */
const deniedProject = (actor: Actor) =>
  new ServiceError("no_encontrado", "No encontramos lo que busca.", { deniedUserId: actor.userId });

export function requireId(value: string) {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw notFound();
  return id.data;
}

type Project = typeof clientProject.$inferSelect;

/** `lock`: bloquea el proyecto hasta terminar, para que sus cambios pasen de uno en uno. */
export async function authorizeManager(
  tx: Executor,
  actor: Actor,
  projectId: string,
  { lock = false } = {},
): Promise<Project> {
  const id = z.uuid().safeParse(projectId).data;
  if (!id) throw deniedProject(actor);
  if (lock) {
    // Primero el turno y después el permiso, para comprobarlo con los datos más recientes.
    await tx.select({ id: clientProject.id }).from(clientProject).where(eq(clientProject.id, id)).for("update");
  }
  await authorize(tx, actor, "proyectos_privados.gestionar");
  const [row] = await tx
    .select({ project: clientProject })
    .from(clientProject)
    .innerJoin(
      projectAssignment,
      and(eq(projectAssignment.projectId, clientProject.id), eq(projectAssignment.userId, actor.userId)),
    )
    .where(eq(clientProject.id, id));
  if (!row) throw deniedProject(actor);
  return row.project;
}

/** Proyectos que puede ver un cliente: de sus empresas activas y marcados como visibles. */
const visibleToClient = (userId: string) =>
  and(eq(organizationMember.userId, userId), isNull(organization.suspendedAt), isNotNull(clientProject.visibleAt));

export async function authorizeClient(tx: Executor, actor: Actor, projectId: string): Promise<Project> {
  const id = z.uuid().safeParse(projectId).data;
  if (!id) throw deniedProject(actor);
  await authorizePortal(tx, actor);
  const [row] = await tx
    .select({ project: clientProject })
    .from(clientProject)
    .innerJoin(organization, eq(organization.id, clientProject.organizationId))
    .innerJoin(organizationMember, eq(organizationMember.organizationId, organization.id))
    .where(and(eq(clientProject.id, id), visibleToClient(actor.userId)));
  if (!row) throw deniedProject(actor);
  return row.project;
}

/** Proyectos que puede ver el cliente que hace la solicitud. */
export async function listVisibleProjects(tx: Executor, actor: Actor) {
  await authorizePortal(tx, actor);
  return tx
    .select({ id: clientProject.id, name: clientProject.name, organization: organization.name })
    .from(clientProject)
    .innerJoin(organization, eq(organization.id, clientProject.organizationId))
    .innerJoin(organizationMember, eq(organizationMember.organizationId, organization.id))
    .where(visibleToClient(actor.userId))
    .orderBy(asc(clientProject.name), asc(clientProject.id));
}

/* ---------- Datos guardados ---------- */

function checkVersion(schemaVersion: number) {
  // Aquí irán las conversiones cuando exista una versión 2.
  if (schemaVersion !== PORTAL_SCHEMA_VERSION) throw new Error(`Versión de datos desconocida: ${schemaVersion}`);
}

export function readInfo(row: Pick<Project, "schemaVersion" | "data">): ProjectInfo {
  checkVersion(row.schemaVersion);
  return draftSchema(projectInfoFields).parse(row.data);
}

export function parseRecord(kind: RecordKind, data: unknown): AnyValues {
  return draftSchema<Fields>(getRecordType(kind).fields).parse(convertOld(kind, data)) as AnyValues;
}

/** Datos guardados con campos que ya no existen. */
function convertOld(kind: RecordKind, data: unknown) {
  if (kind === "documento" && data && typeof data === "object" && "categoria" in data) {
    const rest: Record<string, unknown> = { ...(data as Record<string, unknown>) };
    delete rest.categoria;
    return rest;
  }
  return data;
}

export function readRecord(row: Pick<typeof projectRecord.$inferSelect, "kind" | "schemaVersion" | "data">) {
  checkVersion(row.schemaVersion);
  return parseRecord(row.kind, row.data);
}

export async function readStages(tx: Executor, projectId: string): Promise<Stage[]> {
  const rows = await tx
    .select()
    .from(projectStage)
    .where(eq(projectStage.projectId, projectId))
    .orderBy(asc(projectStage.position), asc(projectStage.id));
  return rows.map(({ id, name, phase, responsible, weight, progress, plannedStart, plannedEnd, actualStart, actualEnd }) => ({
    id,
    name,
    phase,
    responsible: (responsibles as readonly string[]).includes(responsible) ? (responsible as Responsible) : "",
    weight,
    progress,
    plannedStart: plannedStart ?? "",
    plannedEnd: plannedEnd ?? "",
    actualStart: actualStart ?? "",
    actualEnd: actualEnd ?? "",
  }));
}

/* ---------- Lo que ve el cliente ---------- */

export type ClientFile = {
  id: string;
  number: number;
  name: string;
  bytes: number;
  image: boolean;
  createdAt: Date;
};

export type ClientRecord = {
  id: string;
  kind: RecordKind;
  data: AnyValues;
  /** Nombre de la etapa, solo si el cronograma es visible. */
  stage?: string;
  /** Versiones visibles, de la más reciente a la más antigua. */
  files: ClientFile[];
};

export type ClientView = {
  id: string;
  name: string;
  info: ProjectInfo;
  /** Vacío si el cronograma está oculto. */
  stages: Stage[];
  progress?: number;
  records: ClientRecord[];
  /** Hoy en Colombia, para separar las próximas visitas del historial. */
  today: string;
};

/**
 * Arma lo que ve el cliente. La usan el portal y la vista previa del gestor, así
 * que no pueden mostrar cosas distintas. Se llama después de comprobar el acceso.
 */
export async function buildClientView(tx: Executor, project: Project): Promise<ClientView> {
  const stages = project.scheduleVisibleAt ? await readStages(tx, project.id) : [];
  const stageNames = new Map(stages.map((stage) => [stage.id, stage.name]));

  const rows = await tx
    .select()
    .from(projectRecord)
    .where(
      and(
        eq(projectRecord.projectId, project.id),
        isNotNull(projectRecord.visibleAt),
        isNull(projectRecord.archivedAt),
      ),
    );
  const files =
    rows.length > 0
      ? await tx
          .select()
          .from(projectFile)
          .where(
            and(
              eq(projectFile.projectId, project.id),
              inArray(projectFile.recordId, rows.map((row) => row.id)),
              isNotNull(projectFile.visibleAt),
              eq(projectFile.status, "disponible"),
            ),
          )
          .orderBy(desc(projectFile.number))
      : [];

  const records = rows
    .map((row): ClientRecord => {
      const stage = row.stageId ? stageNames.get(row.stageId) : undefined;
      return {
        id: row.id,
        kind: row.kind,
        data: readRecord(row),
        ...(stage ? { stage } : {}),
        files: files
          .filter((file) => file.recordId === row.id)
          .map(({ id, number, name, bytes, contentType, createdAt }) => ({
            id,
            number,
            name,
            bytes,
            image: contentType.startsWith("image/"),
            createdAt,
          })),
      };
    })
    // Por ejemplo, una garantía sin su soporte no se muestra.
    .filter((record) => record.files.length > 0 || !getRecordType(record.kind).needsFile(record.data));

  return {
    id: project.id,
    name: project.name,
    info: readInfo(project),
    stages,
    progress: overallProgress(stages),
    records: sortRecords(records),
    today: todayInBogota(),
  };
}
