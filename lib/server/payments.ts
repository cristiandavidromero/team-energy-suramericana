import "server-only";

import { and, asc, desc, eq, sql } from "drizzle-orm";

import { authUser, clientProject, organization, organizationMember, paymentEntry } from "@/db/schema";
import { todayInBogota } from "@/lib/portal/format-day";
import { paymentEntrySchema, paymentTotals, type PaymentEntryInput } from "@/lib/portal/payments";

import { authorize, type Actor } from "./access";
import { recordAudit } from "./audit";
import { getDb, type Executor } from "./db";
import { ServiceError } from "./errors";
import { authorizeClient, notFound, requireId } from "./private-projects";

// Pagos de los proyectos de clientes. Finanzas los registra a partir de la
// contabilidad. El cliente los ve solo si la empresa se lo permite y el
// proyecto los muestra. Los movimientos no se cambian ni se borran.

type Project = typeof clientProject.$inferSelect;

/** `lock`: los cambios del mismo proyecto pasan de uno en uno. */
async function authorizeFinance(tx: Executor, actor: Actor, projectId: string, { lock = false } = {}) {
  const id = requireId(projectId);
  if (lock) await tx.select({ id: clientProject.id }).from(clientProject).where(eq(clientProject.id, id)).for("update");
  await authorize(tx, actor, "pagos.gestionar");
  const [project] = await tx.select().from(clientProject).where(eq(clientProject.id, id));
  if (!project) throw notFound();
  return project;
}

function audit(tx: Executor, actor: Actor, projectId: string, action: string, details: Record<string, unknown> = {}) {
  // Sin valores ni conceptos: la auditoría no copia los datos del cliente.
  return recordAudit(tx, { actorId: actor.userId, action: `pago.${action}`, entityType: "proyecto_privado", entityId: projectId, details });
}

const readEntries = (tx: Executor, projectId: string) =>
  tx
    .select({
      id: paymentEntry.id,
      kind: paymentEntry.kind,
      amount: paymentEntry.amount,
      occurredOn: paymentEntry.occurredOn,
      concept: paymentEntry.concept,
      reference: paymentEntry.reference,
      reversesId: paymentEntry.reversesId,
      createdAt: paymentEntry.createdAt,
      createdBy: authUser.name,
    })
    .from(paymentEntry)
    .innerJoin(authUser, eq(authUser.id, paymentEntry.createdBy))
    .where(eq(paymentEntry.projectId, projectId))
    .orderBy(desc(paymentEntry.occurredOn), desc(paymentEntry.createdAt));

/* ---------- Finanzas ---------- */

export async function listPaymentProjects(actor: Actor) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "pagos.gestionar");
    const projects = await tx
      .select({
        id: clientProject.id,
        name: clientProject.name,
        organization: organization.name,
        paymentsVisibleAt: clientProject.paymentsVisibleAt,
      })
      .from(clientProject)
      .innerJoin(organization, eq(organization.id, clientProject.organizationId))
      .orderBy(asc(organization.name), asc(clientProject.name), asc(clientProject.id));
    const entries = await tx.select({ projectId: paymentEntry.projectId, kind: paymentEntry.kind, amount: paymentEntry.amount }).from(paymentEntry);
    return projects.map(({ paymentsVisibleAt, ...project }) => {
      const own = entries.filter((entry) => entry.projectId === project.id);
      return { ...project, visible: paymentsVisibleAt !== null, movements: own.length, totals: paymentTotals(own) };
    });
  });
}

export async function getPaymentLedger(actor: Actor, projectId: string) {
  return getDb().transaction(async (tx) => {
    const project = await authorizeFinance(tx, actor, projectId);
    const [owner] = await tx.select({ name: organization.name }).from(organization).where(eq(organization.id, project.organizationId));
    const entries = await readEntries(tx, project.id);
    const viewers = await tx
      .select({ name: authUser.name })
      .from(organizationMember)
      .innerJoin(authUser, eq(authUser.id, organizationMember.userId))
      .where(and(eq(organizationMember.organizationId, project.organizationId), eq(organizationMember.canSeePayments, true)))
      .orderBy(asc(authUser.name));
    const reversed = new Set(entries.flatMap((entry) => entry.reversesId ?? []));
    return {
      id: project.id,
      name: project.name,
      organization: owner.name,
      visible: project.paymentsVisibleAt !== null,
      projectVisible: project.visibleAt !== null,
      viewers: viewers.map((viewer) => viewer.name),
      totals: paymentTotals(entries),
      entries: entries.map((entry) => ({ ...entry, reversed: reversed.has(entry.id) })),
    };
  });
}

export async function addPaymentEntry(actor: Actor, projectId: string, input: PaymentEntryInput) {
  const entry = paymentEntrySchema.parse(input);
  return getDb().transaction(async (tx) => {
    const project = await authorizeFinance(tx, actor, projectId, { lock: true });
    const [created] = await tx
      .insert(paymentEntry)
      .values({ projectId: project.id, ...entry, reference: entry.reference || null, createdBy: actor.userId })
      .returning({ id: paymentEntry.id });
    await audit(tx, actor, project.id, "registrado", { movimiento: created.id, tipo: entry.kind });
    return created;
  });
}

/** Anula un movimiento con otro del mismo valor y signo contrario. */
export async function reversePaymentEntry(actor: Actor, projectId: string, entryId: string) {
  return getDb().transaction(async (tx) => {
    const project = await authorizeFinance(tx, actor, projectId, { lock: true });
    const [original] = await tx
      .select()
      .from(paymentEntry)
      .where(and(eq(paymentEntry.id, requireId(entryId)), eq(paymentEntry.projectId, project.id)));
    if (!original) throw notFound();
    if (original.reversesId) throw new ServiceError("conflicto", "Una anulación no se puede anular. Registre otro movimiento.");
    const [already] = await tx.select({ id: paymentEntry.id }).from(paymentEntry).where(eq(paymentEntry.reversesId, original.id));
    if (already) throw new ServiceError("conflicto", "Este movimiento ya está anulado.");

    const [created] = await tx
      .insert(paymentEntry)
      .values({
        projectId: project.id,
        kind: original.kind,
        amount: -original.amount,
        occurredOn: todayInBogota(),
        concept: `Anulación: ${original.concept}`.slice(0, 200),
        reference: original.reference,
        reversesId: original.id,
        createdBy: actor.userId,
      })
      .returning({ id: paymentEntry.id });
    await audit(tx, actor, project.id, "anulado", { movimiento: original.id, anulacion: created.id });
    return created;
  });
}

export async function setPaymentsVisible(actor: Actor, projectId: string, visible: boolean) {
  await getDb().transaction(async (tx) => {
    const project = await authorizeFinance(tx, actor, projectId, { lock: true });
    if ((project.paymentsVisibleAt !== null) === visible) return;
    await tx
      .update(clientProject)
      .set({ paymentsVisibleAt: visible ? sql`now()` : null })
      .where(eq(clientProject.id, project.id));
    await audit(tx, actor, project.id, visible ? "mostrados" : "ocultados");
  });
}

/* ---------- Cliente ---------- */

/** El proyecto muestra los pagos y la empresa le permite verlos a esta persona. */
export async function clientCanSeePayments(tx: Executor, actor: Actor, project: Project) {
  if (!project.paymentsVisibleAt) return false;
  const [member] = await tx
    .select({ userId: organizationMember.userId })
    .from(organizationMember)
    .where(
      and(
        eq(organizationMember.organizationId, project.organizationId),
        eq(organizationMember.userId, actor.userId),
        eq(organizationMember.canSeePayments, true),
      ),
    );
  return member !== undefined;
}

/** Para mostrar el módulo en el menú. */
export async function canClientSeePayments(actor: Actor, projectId: string) {
  return getDb().transaction(async (tx) => clientCanSeePayments(tx, actor, await authorizeClient(tx, actor, projectId)));
}

/** Sin permiso, responde igual que si no existieran. */
export async function getClientPayments(actor: Actor, projectId: string) {
  return getDb().transaction(async (tx) => {
    const project = await authorizeClient(tx, actor, projectId);
    if (!(await clientCanSeePayments(tx, actor, project))) throw notFound();
    const entries = await readEntries(tx, project.id);
    return {
      totals: paymentTotals(entries),
      /** Último registro. */
      updatedAt: entries.map((entry) => entry.createdAt).sort((a, b) => b.getTime() - a.getTime())[0],
      // Sin quién lo registró: es un dato interno.
      entries: entries.map(({ id, kind, amount, occurredOn, concept, reference, reversesId }) => ({
        id,
        kind,
        amount,
        occurredOn,
        concept,
        reference,
        reversesId,
      })),
    };
  });
}
