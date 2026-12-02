import "server-only";

import { and, asc, desc, eq, inArray, isNull, or, sql, type SQL } from "drizzle-orm";

import { authUser, clientProject, organization, organizationMember, supportCase, supportEvent, userRole } from "@/db/schema";
import type { CaseEventKind, CaseStatus } from "@/lib/portal/kinds";
import { portalPath } from "@/lib/portal/paths";
import { caseChangeSchema, messageSchema, newCaseSchema, openStatuses, type CaseChange } from "@/lib/portal/support";

import { authorize, type Actor } from "./access";
import { recordAudit } from "./audit";
import { getDb, type Executor } from "./db";
import { ServiceError } from "./errors";
import { consumeLimit } from "./limits";
import { notify } from "./notify";
import { authorizeClient, notFound, requireId } from "./private-projects";

// Casos de soporte. El cliente los crea sobre sus proyectos visibles; el equipo
// con el rol Soporte los atiende. Las notas internas nunca llegan al cliente.

const DAY = 24 * 60 * 60 * 1000;
const LIMITS = { cases: 10, messages: 60 };

async function limit(key: string, max: number) {
  if (!(await consumeLimit(key, max, DAY))) {
    throw new ServiceError("demasiados_intentos", "Llegó al límite de hoy. Si es urgente, comuníquese por teléfono con Team Energy.");
  }
}

function audit(tx: Executor, actor: Actor, caseId: string, action: string, details: Record<string, unknown> = {}) {
  // Sin el texto de los mensajes.
  return recordAudit(tx, { actorId: actor.userId, action: `soporte.${action}`, entityType: "caso_soporte", entityId: caseId, details });
}

async function addEvent(
  tx: Executor,
  supportCaseRow: { id: string; projectId: string },
  authorId: string,
  kind: CaseEventKind,
  content: { body?: string; value?: string },
) {
  await tx.insert(supportEvent).values({
    projectId: supportCaseRow.projectId,
    caseId: supportCaseRow.id,
    authorId,
    kind,
    body: content.body ?? null,
    value: content.value ?? null,
  });
}

/** Correos de las personas del equipo de soporte que pueden atender. */
async function supportEmails(tx: Executor, only?: string | null) {
  const rows = await tx
    .select({ id: authUser.id, email: authUser.email })
    .from(authUser)
    .innerJoin(userRole, and(eq(userRole.userId, authUser.id), eq(userRole.role, "soporte")))
    .where(isNull(authUser.blockedAt));
  const chosen = only ? rows.filter((row) => row.id === only) : [];
  return (chosen.length > 0 ? chosen : rows).map((row) => row.email);
}

/** Correo de quien creó el caso, si todavía tiene acceso a la empresa. */
async function creatorEmail(tx: Executor, caseId: string) {
  const [row] = await tx
    .select({ email: authUser.email })
    .from(supportCase)
    .innerJoin(clientProject, eq(clientProject.id, supportCase.projectId))
    .innerJoin(authUser, eq(authUser.id, supportCase.createdBy))
    .innerJoin(
      organizationMember,
      and(eq(organizationMember.organizationId, clientProject.organizationId), eq(organizationMember.userId, supportCase.createdBy)),
    )
    .where(and(eq(supportCase.id, caseId), isNull(authUser.blockedAt)));
  return row ? [row.email] : [];
}

const staffLink = (id: string) => `/admin/soporte/${id}`;
const clientLink = (projectId: string, id: string) => portalPath(projectId, `soporte/${id}`);

/* ---------- Cliente ---------- */

export async function listClientCases(actor: Actor, projectId: string) {
  return getDb().transaction(async (tx) => {
    const project = await authorizeClient(tx, actor, projectId);
    return tx
      .select({
        id: supportCase.id,
        number: supportCase.number,
        title: supportCase.title,
        category: supportCase.category,
        status: supportCase.status,
        updatedAt: supportCase.updatedAt,
      })
      .from(supportCase)
      .where(eq(supportCase.projectId, project.id))
      .orderBy(desc(supportCase.updatedAt));
  });
}

/** El caso con su historial, sin notas internas ni cambios internos. */
export async function getClientCase(actor: Actor, projectId: string, caseId: string) {
  return getDb().transaction(async (tx) => {
    const project = await authorizeClient(tx, actor, projectId);
    const [row] = await tx
      .select()
      .from(supportCase)
      .where(and(eq(supportCase.id, requireId(caseId)), eq(supportCase.projectId, project.id)));
    if (!row) throw notFound();
    const members = await tx
      .select({ userId: organizationMember.userId })
      .from(organizationMember)
      .where(eq(organizationMember.organizationId, project.organizationId));
    const fromClient = new Set(members.map((member) => member.userId));
    const events = await tx
      .select({ id: supportEvent.id, kind: supportEvent.kind, body: supportEvent.body, value: supportEvent.value, createdAt: supportEvent.createdAt, authorId: supportEvent.authorId, authorName: authUser.name })
      .from(supportEvent)
      .innerJoin(authUser, eq(authUser.id, supportEvent.authorId))
      .where(and(eq(supportEvent.caseId, row.id), inArray(supportEvent.kind, ["mensaje", "estado"])))
      .orderBy(asc(supportEvent.id));
    return {
      id: row.id,
      number: row.number,
      title: row.title,
      category: row.category,
      status: row.status,
      createdAt: row.createdAt,
      events: events.map(({ authorId, authorName, ...event }) => ({
        ...event,
        // El cliente no ve los nombres del equipo.
        author: fromClient.has(authorId) ? authorName : "Team Energy",
        fromClient: fromClient.has(authorId),
      })),
    };
  });
}

export async function createCase(actor: Actor, projectId: string, input: unknown) {
  const data = newCaseSchema.parse(input);
  const { created, recipients } = await getDb().transaction(async (tx) => {
    const project = await authorizeClient(tx, actor, projectId);
    await limit(`soporte-caso:${actor.userId}`, LIMITS.cases);
    const [row] = await tx
      .insert(supportCase)
      .values({ projectId: project.id, createdBy: actor.userId, title: data.title, category: data.category })
      .returning({ id: supportCase.id, projectId: supportCase.projectId, number: supportCase.number });
    await addEvent(tx, row, actor.userId, "mensaje", { body: data.body });
    await audit(tx, actor, row.id, "creado", { numero: row.number });
    return { created: row, recipients: await supportEmails(tx) };
  });
  await notify(recipients, {
    subject: `Caso de soporte nuevo N.º ${created.number}`,
    lines: [`Un cliente creó el caso N.º ${created.number}. Ingrese al panel para atenderlo.`],
    action: { label: "Ver el caso", path: staffLink(created.id) },
  });
  return { id: created.id, number: created.number };
}

export async function replyAsClient(actor: Actor, projectId: string, caseId: string, input: unknown) {
  const body = messageSchema.parse(input);
  const result = await getDb().transaction(async (tx) => {
    const project = await authorizeClient(tx, actor, projectId);
    const [row] = await tx
      .select()
      .from(supportCase)
      .where(and(eq(supportCase.id, requireId(caseId)), eq(supportCase.projectId, project.id)))
      .for("update");
    if (!row) throw notFound();
    if (row.status === "cerrado") throw new ServiceError("conflicto", "Este caso está cerrado. Si necesita ayuda, cree un caso nuevo.");
    await limit(`soporte-mensaje:${actor.userId}`, LIMITS.messages);
    await addEvent(tx, row, actor.userId, "mensaje", { body });
    // Si el equipo esperaba su respuesta o lo dio por resuelto, vuelve a quedar abierto.
    const reopen = row.status === "esperando_cliente" || row.status === "resuelto";
    if (reopen) await addEvent(tx, row, actor.userId, "estado", { value: "abierto" });
    await tx
      .update(supportCase)
      .set({ ...(reopen ? { status: "abierto" as const } : {}), version: sql`${supportCase.version} + 1`, updatedAt: sql`now()` })
      .where(eq(supportCase.id, row.id));
    await audit(tx, actor, row.id, "respuesta_cliente");
    return { row, recipients: await supportEmails(tx, row.assigneeId) };
  });
  await notify(result.recipients, {
    subject: `Respuesta del cliente en el caso N.º ${result.row.number}`,
    lines: [`El cliente respondió en el caso N.º ${result.row.number}. Ingrese al panel para leerla.`],
    action: { label: "Ver el caso", path: staffLink(result.row.id) },
  });
}

/* ---------- Equipo ---------- */

export type CaseView = "abiertos" | "resueltos" | "cerrados";
export type CaseOwner = "mios" | "sin_asignar" | "todos";

const viewStatuses: Record<CaseView, readonly CaseStatus[]> = {
  abiertos: openStatuses,
  resueltos: ["resuelto"],
  cerrados: ["cerrado"],
};

export async function listCases(actor: Actor, view: CaseView, owner: CaseOwner) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "soporte.atender");
    const filters: SQL[] = [inArray(supportCase.status, [...viewStatuses[view]])];
    if (owner === "mios") filters.push(eq(supportCase.assigneeId, actor.userId));
    if (owner === "sin_asignar") filters.push(isNull(supportCase.assigneeId));
    const assignee = sql<string | null>`(select name from auth_user where id = ${supportCase.assigneeId})`;
    return tx
      .select({
        id: supportCase.id,
        number: supportCase.number,
        title: supportCase.title,
        status: supportCase.status,
        priority: supportCase.priority,
        updatedAt: supportCase.updatedAt,
        project: clientProject.name,
        organization: organization.name,
        assignee,
      })
      .from(supportCase)
      .innerJoin(clientProject, eq(clientProject.id, supportCase.projectId))
      .innerJoin(organization, eq(organization.id, clientProject.organizationId))
      .where(and(...filters))
      .orderBy(desc(supportCase.updatedAt))
      .limit(200);
  });
}

/** Personas que pueden atender casos. Incluye a la persona asignada aunque haya perdido el rol. */
async function supportStaff(tx: Executor, current: string | null) {
  const rows = await tx
    .select({ id: authUser.id, name: authUser.name })
    .from(authUser)
    .leftJoin(userRole, and(eq(userRole.userId, authUser.id), eq(userRole.role, "soporte")))
    .where(or(and(sql`${userRole.role} is not null`, isNull(authUser.blockedAt)), current ? eq(authUser.id, current) : sql`false`))
    .orderBy(asc(authUser.name));
  return rows;
}

export async function getCase(actor: Actor, caseId: string) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "soporte.atender");
    const [row] = await tx
      .select({
        supportCase,
        project: clientProject.name,
        projectVisible: clientProject.visibleAt,
        organization: organization.name,
        creator: authUser.name,
        creatorEmail: authUser.email,
      })
      .from(supportCase)
      .innerJoin(clientProject, eq(clientProject.id, supportCase.projectId))
      .innerJoin(organization, eq(organization.id, clientProject.organizationId))
      .innerJoin(authUser, eq(authUser.id, supportCase.createdBy))
      .where(eq(supportCase.id, requireId(caseId)));
    if (!row) throw notFound();
    const events = await tx
      .select({ id: supportEvent.id, kind: supportEvent.kind, body: supportEvent.body, value: supportEvent.value, createdAt: supportEvent.createdAt, author: authUser.name })
      .from(supportEvent)
      .innerJoin(authUser, eq(authUser.id, supportEvent.authorId))
      .where(eq(supportEvent.caseId, row.supportCase.id))
      .orderBy(asc(supportEvent.id));
    const staff = await supportStaff(tx, row.supportCase.assigneeId);
    const names = new Map(staff.map((person) => [person.id, person.name]));
    return {
      ...row.supportCase,
      project: row.project,
      organization: row.organization,
      creator: row.creator,
      creatorEmail: row.creatorEmail,
      staff,
      events: events.map((event) =>
        // La asignación guarda el identificador: se muestra el nombre.
        event.kind === "asignacion" && event.value ? { ...event, value: names.get(event.value) ?? "Otra persona" } : event,
      ),
    };
  });
}

async function findCaseForStaff(tx: Executor, actor: Actor, caseId: string) {
  await authorize(tx, actor, "soporte.atender");
  const [row] = await tx.select().from(supportCase).where(eq(supportCase.id, requireId(caseId))).for("update");
  if (!row) throw notFound();
  return row;
}

export async function replyAsStaff(actor: Actor, caseId: string, input: { body: unknown; internal: boolean }) {
  const body = messageSchema.parse(input.body);
  const internal = input.internal === true;
  const result = await getDb().transaction(async (tx) => {
    const row = await findCaseForStaff(tx, actor, caseId);
    if (row.status === "cerrado" && !internal) {
      throw new ServiceError("conflicto", "El caso está cerrado. Cámbielo de estado antes de escribirle al cliente.");
    }
    await addEvent(tx, row, actor.userId, internal ? "nota_interna" : "mensaje", { body });
    await tx
      .update(supportCase)
      .set({ version: sql`${supportCase.version} + 1`, updatedAt: sql`now()` })
      .where(eq(supportCase.id, row.id));
    await audit(tx, actor, row.id, internal ? "nota_interna" : "respuesta_equipo");
    return { row, recipients: internal ? [] : await creatorEmail(tx, row.id) };
  });
  await notify(result.recipients, {
    subject: `Respuesta en su caso N.º ${result.row.number}`,
    lines: [`Team Energy respondió en su caso de soporte N.º ${result.row.number}. Ingrese a Mi Team Energy para leer la respuesta.`],
    action: { label: "Ver mi caso", path: clientLink(result.row.projectId, result.row.id) },
  });
}

/** Estado, prioridad y persona asignada. Cada cambio queda en el historial. */
export async function updateCase(actor: Actor, caseId: string, version: number, input: CaseChange) {
  const change = caseChangeSchema.parse(input);
  const result = await getDb().transaction(async (tx) => {
    const row = await findCaseForStaff(tx, actor, caseId);
    if (row.version !== version) {
      throw new ServiceError("conflicto", "Otra persona cambió este caso. Recargue la página para ver lo más reciente.");
    }
    const assigneeId = change.assigneeId || null;
    if (assigneeId && assigneeId !== row.assigneeId) {
      const [person] = await tx
        .select({ id: authUser.id })
        .from(authUser)
        .innerJoin(userRole, and(eq(userRole.userId, authUser.id), eq(userRole.role, "soporte")))
        .where(and(eq(authUser.id, assigneeId), isNull(authUser.blockedAt)));
      if (!person) throw new ServiceError("datos_invalidos", "Esa persona no puede atender casos.");
    }

    const changes: [CaseEventKind, string][] = [];
    if (change.status !== row.status) changes.push(["estado", change.status]);
    if (change.priority !== row.priority) changes.push(["prioridad", change.priority]);
    if (assigneeId !== row.assigneeId) changes.push(["asignacion", assigneeId ?? ""]);
    if (changes.length === 0) return { row, version: row.version, statusChanged: false, newAssignee: null };

    for (const [kind, value] of changes) {
      // Quitar la asignación se guarda como "sin asignar".
      await addEvent(tx, row, actor.userId, kind, { value: value || "sin_asignar" });
    }
    const [saved] = await tx
      .update(supportCase)
      .set({ status: change.status, priority: change.priority, assigneeId, version: sql`${supportCase.version} + 1`, updatedAt: sql`now()` })
      .where(eq(supportCase.id, row.id))
      .returning({ version: supportCase.version });
    await audit(tx, actor, row.id, "actualizado", Object.fromEntries(changes.map(([kind]) => [kind, true])));
    const statusChanged = change.status !== row.status;
    return {
      row,
      version: saved.version,
      statusChanged,
      clientRecipients: statusChanged && change.status !== "abierto" && change.status !== "en_proceso" ? await creatorEmail(tx, row.id) : [],
      newAssignee: assigneeId && assigneeId !== row.assigneeId && assigneeId !== actor.userId ? await supportEmails(tx, assigneeId) : null,
    };
  });

  if ("clientRecipients" in result && result.clientRecipients?.length) {
    await notify(result.clientRecipients, {
      subject: `Su caso N.º ${result.row.number} cambió de estado`,
      lines: [`Su caso de soporte N.º ${result.row.number} tiene un estado nuevo. Ingrese a Mi Team Energy para verlo.`],
      action: { label: "Ver mi caso", path: clientLink(result.row.projectId, result.row.id) },
    });
  }
  if (result.newAssignee?.length) {
    await notify(result.newAssignee, {
      subject: `Le asignaron el caso N.º ${result.row.number}`,
      lines: [`Le asignaron el caso de soporte N.º ${result.row.number}.`],
      action: { label: "Ver el caso", path: staffLink(result.row.id) },
    });
  }
  return { version: result.version };
}
