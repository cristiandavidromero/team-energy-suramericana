import "server-only";

import { aliasedTable, and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";

import {
  authUser,
  referralCommission,
  referralCommissionAdjustment,
  referralCommissionEvent,
  referralLead,
  referralTerms,
} from "@/db/schema";
import type { CommissionStatus } from "@/lib/portal/kinds";
import { computeCommission } from "@/lib/referrals/rules";

import { authorize, type Actor } from "./access";
import { recordAudit } from "./audit";
import { getDb, type Executor } from "./db";
import { ServiceError } from "./errors";
import { notify } from "./notify";

// Comisiones de referidos. Tres personas distintas la solicitan, la aprueban y
// registran su pago, y ninguna puede ser el referidor. La base también lo exige.

const notFound = () => new ServiceError("no_encontrado", "No encontramos lo que busca.");

function requireId(value: string) {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw notFound();
  return id.data;
}

function audit(tx: Executor, actor: Actor, action: string, id: string, details: Record<string, unknown> = {}) {
  return recordAudit(tx, { actorId: actor.userId, action: `comision.${action}`, entityType: "comision", entityId: id, details });
}

export async function listCommissions(actor: Actor) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "comisiones.gestionar");
    const referrerUser = aliasedTable(authUser, "referrer_user");
    const pending = await tx
      .select({ id: referralLead.id, name: referralLead.name, referrer: referrerUser.name, updatedAt: referralLead.updatedAt })
      .from(referralLead)
      .innerJoin(referrerUser, eq(referrerUser.id, referralLead.referrerId))
      .leftJoin(referralCommission, eq(referralCommission.leadId, referralLead.id))
      .where(and(eq(referralLead.status, "ganado"), isNull(referralCommission.id)))
      .orderBy(asc(referralLead.updatedAt));
    const commissions = await tx
      .select({
        id: referralCommission.id,
        status: referralCommission.status,
        amount: referralCommission.amount,
        lead: referralLead.name,
        referrer: referrerUser.name,
        updatedAt: referralCommission.updatedAt,
      })
      .from(referralCommission)
      .innerJoin(referralLead, eq(referralLead.id, referralCommission.leadId))
      .innerJoin(referrerUser, eq(referrerUser.id, referralCommission.referrerId))
      .orderBy(desc(referralCommission.updatedAt));
    return { pending, commissions };
  });
}

export async function getCommission(actor: Actor, commissionId: string) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "comisiones.gestionar");
    const [row] = await tx
      .select({ commission: referralCommission, lead: referralLead.name, document: referralLead.document, terms: referralTerms.number, example: referralTerms.example })
      .from(referralCommission)
      .innerJoin(referralLead, eq(referralLead.id, referralCommission.leadId))
      .innerJoin(referralTerms, eq(referralTerms.id, referralCommission.termsId))
      .where(eq(referralCommission.id, requireId(commissionId)));
    if (!row) throw notFound();
    const { commission } = row;
    const ids = [commission.referrerId, commission.requestedBy, commission.approvedBy, commission.paidBy].filter(Boolean) as string[];
    const people = ids.length
      ? await tx.select({ id: authUser.id, name: authUser.name }).from(authUser).where(inArray(authUser.id, ids))
      : [];
    const name = (id: string | null) => (id ? (people.find((person) => person.id === id)?.name ?? "Otra persona") : undefined);
    const events = await tx
      .select({ id: referralCommissionEvent.id, status: referralCommissionEvent.status, note: referralCommissionEvent.note, createdAt: referralCommissionEvent.createdAt, author: authUser.name })
      .from(referralCommissionEvent)
      .innerJoin(authUser, eq(authUser.id, referralCommissionEvent.authorId))
      .where(eq(referralCommissionEvent.commissionId, commission.id))
      .orderBy(asc(referralCommissionEvent.id));
    const adjustments = await tx
      .select({ id: referralCommissionAdjustment.id, amount: referralCommissionAdjustment.amount, reason: referralCommissionAdjustment.reason, createdAt: referralCommissionAdjustment.createdAt, author: authUser.name })
      .from(referralCommissionAdjustment)
      .innerJoin(authUser, eq(authUser.id, referralCommissionAdjustment.createdBy))
      .where(eq(referralCommissionAdjustment.commissionId, commission.id))
      .orderBy(asc(referralCommissionAdjustment.createdAt));
    return {
      ...commission,
      lead: row.lead,
      document: row.document,
      termsNumber: row.terms,
      termsExample: row.example,
      referrerName: name(commission.referrerId),
      requestedByName: name(commission.requestedBy),
      approvedByName: name(commission.approvedBy),
      paidByName: name(commission.paidBy),
      events,
      adjustments,
      total: (commission.amount ?? 0) + adjustments.reduce((sum, item) => sum + item.amount, 0),
    };
  });
}

/** Abre la comisión de un prospecto ganado, con la modalidad y la versión que se fijaron al aceptarlo. */
export async function openCommission(actor: Actor, leadId: string) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "comisiones.gestionar");
    const [lead] = await tx.select().from(referralLead).where(eq(referralLead.id, requireId(leadId))).for("update");
    if (!lead) throw notFound();
    if (lead.status !== "ganado" || !lead.modality || !lead.appliedTermsId) {
      throw new ServiceError("conflicto", "Solo un prospecto ganado puede tener comisión.");
    }
    if (lead.referrerId === actor.userId) throw new ServiceError("sin_permiso", "No puede gestionar su propia comisión.");
    const [terms] = await tx.select().from(referralTerms).where(eq(referralTerms.id, lead.appliedTermsId));
    const [created] = await tx
      .insert(referralCommission)
      .values({
        leadId: lead.id,
        referrerId: lead.referrerId,
        termsId: terms.id,
        modality: lead.modality,
        rate: lead.modality === "comercial" ? terms.commercialRate : terms.managedRate,
      })
      .onConflictDoNothing()
      .returning({ id: referralCommission.id });
    if (!created) throw new ServiceError("conflicto", "Este prospecto ya tiene una comisión.");
    await tx.insert(referralCommissionEvent).values({ commissionId: created.id, authorId: actor.userId, status: "pendiente" });
    await audit(tx, actor, "abierta", created.id);
    return created;
  });
}

const stepSchema = z.discriminatedUnion("step", [
  z.strictObject({ step: z.literal("causar"), note: z.string().trim().min(5, "Explique qué se cumplió.").max(2000) }),
  z.strictObject({
    step: z.literal("solicitar"),
    baseAmount: z.number("Escriba la base.").int("Escriba la base en pesos, sin centavos.").positive("La base debe ser mayor que 0.").max(10_000_000_000_000),
    note: z.string().trim().min(5, "Explique de dónde sale la base.").max(2000),
  }),
  z.strictObject({ step: z.literal("aprobar"), note: z.string().trim().max(2000) }),
  z.strictObject({ step: z.literal("programar"), date: z.iso.date("Escriba la fecha."), note: z.string().trim().max(2000) }),
  z.strictObject({
    step: z.literal("pagar"),
    date: z.iso.date("Escriba la fecha del pago."),
    reference: z.string().trim().min(2, "Escriba el comprobante del pago.").max(80),
    note: z.string().trim().max(2000),
  }),
  z.strictObject({ step: z.literal("descartar"), note: z.string().trim().min(5, "Explique el motivo.").max(2000) }),
]);

export type CommissionStep = z.input<typeof stepSchema>;

const from: Record<CommissionStep["step"], readonly CommissionStatus[]> = {
  causar: ["pendiente"],
  solicitar: ["causada"],
  aprobar: ["en_aprobacion"],
  programar: ["aprobada"],
  pagar: ["aprobada", "programada"],
  descartar: ["pendiente", "causada", "en_aprobacion", "aprobada", "programada"],
};

/** Avanza la comisión un paso. Cada paso queda en el historial. */
export async function advanceCommission(actor: Actor, commissionId: string, version: number, input: CommissionStep) {
  const step = stepSchema.parse(input);
  const result = await getDb().transaction(async (tx) => {
    await authorize(tx, actor, "comisiones.gestionar");
    const [commission] = await tx
      .select()
      .from(referralCommission)
      .where(eq(referralCommission.id, requireId(commissionId)))
      .for("update");
    if (!commission) throw notFound();
    if (commission.version !== version) {
      throw new ServiceError("conflicto", "Otra persona cambió esta comisión. Recargue la página para ver lo más reciente.");
    }
    if (!from[step.step].includes(commission.status)) throw new ServiceError("conflicto", "Ese paso no corresponde al estado actual.");

    const me = actor.userId;
    if (me === commission.referrerId) throw new ServiceError("sin_permiso", "No puede gestionar su propia comisión.");
    if (step.step === "aprobar" && me === commission.requestedBy) {
      throw new ServiceError("sin_permiso", "Otra persona debe aprobarla: usted la solicitó.");
    }
    if (step.step === "pagar" && (me === commission.requestedBy || me === commission.approvedBy)) {
      throw new ServiceError("sin_permiso", "Una tercera persona debe registrar el pago: usted la solicitó o la aprobó.");
    }

    let status: CommissionStatus;
    const values: Partial<typeof referralCommission.$inferInsert> = {};
    switch (step.step) {
      case "causar":
        status = "causada";
        break;
      case "solicitar":
        status = "en_aprobacion";
        Object.assign(values, {
          baseAmount: step.baseAmount,
          amount: computeCommission(step.baseAmount, commission.rate),
          requestedBy: me,
          requestedAt: sql`now()`,
        });
        break;
      case "aprobar":
        status = "aprobada";
        Object.assign(values, { approvedBy: me, approvedAt: sql`now()` });
        break;
      case "programar":
        status = "programada";
        values.scheduledOn = step.date;
        break;
      case "pagar":
        status = "pagada";
        Object.assign(values, { paidBy: me, paidOn: step.date, paymentReference: step.reference });
        break;
      case "descartar":
        status = ["pendiente", "causada"].includes(commission.status) ? "no_procede" : "anulada";
        break;
    }
    const [saved] = await tx
      .update(referralCommission)
      .set({ ...values, status, version: sql`${referralCommission.version} + 1`, updatedAt: sql`now()` })
      .where(eq(referralCommission.id, commission.id))
      .returning({ version: referralCommission.version });
    await tx.insert(referralCommissionEvent).values({ commissionId: commission.id, authorId: me, status, note: step.note || null });
    await audit(tx, actor, step.step, commission.id, { estado: status });
    const [owner] = await tx
      .select({ email: authUser.email })
      .from(authUser)
      .where(and(eq(authUser.id, commission.referrerId), isNull(authUser.blockedAt)));
    return { version: saved.version, status, owner };
  });
  if (result.owner && (result.status === "aprobada" || result.status === "pagada")) {
    await notify([result.owner.email], {
      subject: result.status === "pagada" ? "Se registró el pago de una comisión" : "Se aprobó una comisión",
      lines: ["Hay una novedad en una de sus comisiones del programa Gane con Team Energy."],
      action: { label: "Ver mis recomendaciones", path: "/referidos/panel" },
    });
  }
  return { version: result.version };
}

const adjustmentSchema = z.strictObject({
  amount: z.number().int("Escriba el valor en pesos, sin centavos.").refine((value) => value !== 0, "El valor no puede ser 0."),
  reason: z.string().trim().min(5, "Explique el motivo.").max(1000),
});

/** Devoluciones y correcciones después del pago. No cambian la comisión: se suman aparte. */
export async function addCommissionAdjustment(actor: Actor, commissionId: string, input: z.input<typeof adjustmentSchema>) {
  const data = adjustmentSchema.parse(input);
  await getDb().transaction(async (tx) => {
    await authorize(tx, actor, "comisiones.gestionar");
    const [commission] = await tx
      .select()
      .from(referralCommission)
      .where(eq(referralCommission.id, requireId(commissionId)))
      .for("update");
    if (!commission) throw notFound();
    if (commission.status !== "pagada") throw new ServiceError("conflicto", "Los ajustes se registran después del pago.");
    if (commission.referrerId === actor.userId) throw new ServiceError("sin_permiso", "No puede gestionar su propia comisión.");
    const [created] = await tx
      .insert(referralCommissionAdjustment)
      .values({ commissionId: commission.id, amount: data.amount, reason: data.reason, createdBy: actor.userId })
      .returning({ id: referralCommissionAdjustment.id });
    await audit(tx, actor, "ajuste", commission.id, { ajuste: created.id });
  });
}
