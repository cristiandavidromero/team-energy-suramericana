import "server-only";

import { randomInt } from "node:crypto";

import { and, asc, desc, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { z } from "zod";

import {
  authUser,
  referralAcceptance,
  referralApplication,
  referralCommission,
  referralLead,
  referralLeadEvent,
  referralTerms,
  referrer,
  userRole,
} from "@/db/schema";
import { leadModalities, leadStatuses, type LeadStatus } from "@/lib/portal/kinds";
import {
  activeLeadStatuses,
  applicationSchema,
  leadSchema,
  leadTransitions,
  termsSchema,
  visibleCommission,
  type LeadInput,
  type TermsInput,
} from "@/lib/referrals/rules";
import { isStaffRole } from "@/lib/roles";

import { authorize, authorizeReferrer, type Actor } from "./access";
import { recordAudit } from "./audit";
import { getDb, type Executor } from "./db";
import { ServiceError } from "./errors";
import { createInvitation, deliverOrCancel } from "./invitations";
import { consumeLimit } from "./limits";
import { notify } from "./notify";
import { lockUserManagement } from "./user-lock";

// Programa de referidos. Mientras la empresa no apruebe las condiciones (D14),
// solo hay versiones ficticias, que funcionan únicamente en desarrollo. En
// producción, el programa también necesita REFERRALS_ENABLED=1.

const notFound = () => new ServiceError("no_encontrado", "No encontramos lo que busca.");
const closed = () => new ServiceError("no_disponible", "El programa de referidos no está disponible.");

function requireId(value: string) {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw notFound();
  return id.data;
}

type Terms = typeof referralTerms.$inferSelect;

/** Una versión ficticia nunca abre el programa en producción. */
export function isOpen(terms: Pick<Terms, "example"> | undefined) {
  if (!terms) return false;
  if (terms.example) return process.env.NODE_ENV !== "production";
  return process.env.REFERRALS_ENABLED === "1";
}

async function currentTerms(executor: Executor) {
  const [terms] = await executor.select().from(referralTerms).where(eq(referralTerms.status, "vigente"));
  return terms as Terms | undefined;
}

async function requireOpenTerms(executor: Executor) {
  const terms = await currentTerms(executor);
  if (!isOpen(terms)) throw closed();
  return terms!;
}

/** Lo que se muestra al público. Sin condiciones abiertas, no hay programa. */
export async function getProgram() {
  const terms = await currentTerms(getDb());
  if (!isOpen(terms)) return undefined;
  const { id, number, example, title, commercialRate, managedRate, base, causation, payment, participation, protectionDays, body } =
    terms!;
  return { id, number, example, title, commercialRate, managedRate, base, causation, payment, participation, protectionDays, body };
}

export type Program = NonNullable<Awaited<ReturnType<typeof getProgram>>>;

/** Correos de quienes revisan solicitudes y prospectos. */
async function commercialEmails(executor: Executor) {
  const rows = await executor
    .select({ email: authUser.email })
    .from(authUser)
    .innerJoin(userRole, and(eq(userRole.userId, authUser.id), eq(userRole.role, "comercial")))
    .where(isNull(authUser.blockedAt));
  return rows.map((row) => row.email);
}

function audit(executor: Executor, actorId: string | null, action: string, entityType: string, entityId: string, details = {}) {
  // Sin nombres, documentos ni teléfonos: la auditoría no copia datos de los prospectos.
  return recordAudit(executor, { actorId, action: `referidos.${action}`, entityType, entityId, details });
}

/* ---------- Solicitudes ---------- */

/**
 * Solicitud pública para participar. Si el correo ya tiene una solicitud
 * pendiente, responde igual: no revela si existe.
 */
export async function submitApplication(input: unknown) {
  const data = applicationSchema.parse(input);
  const recipients = await getDb().transaction(async (tx) => {
    await requireOpenTerms(tx);
    const [created] = await tx
      .insert(referralApplication)
      .values({ name: data.name, email: data.email, phone: data.phone, city: data.city, message: data.message || null })
      .onConflictDoNothing()
      .returning({ id: referralApplication.id });
    if (!created) return [];
    await audit(tx, null, "solicitud_recibida", "solicitud_referidor", created.id);
    return commercialEmails(tx);
  });
  await notify(recipients, {
    subject: "Nueva solicitud para el programa de referidos",
    lines: ["Una persona pidió participar en el programa de referidos. Ingrese al panel para revisarla."],
    action: { label: "Ver las solicitudes", path: "/admin/referidos" },
  });
}

export async function listApplications(actor: Actor) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "referidos.gestionar");
    return tx
      .select()
      .from(referralApplication)
      .where(eq(referralApplication.status, "pendiente"))
      .orderBy(asc(referralApplication.createdAt));
  });
}

/**
 * Aprueba una solicitud: invita a la persona o, si ya tiene cuenta, le da el
 * rol. Las personas del equipo no pueden participar mientras la empresa no lo
 * defina (D14).
 */
export async function reviewApplication(actor: Actor, applicationId: string, approved: boolean) {
  const id = requireId(applicationId);
  const invitation = await getDb().transaction(async (tx) => {
    await lockUserManagement(tx);
    await authorize(tx, actor, "referidos.gestionar", { confirmed: true });
    const [application] = await tx
      .select()
      .from(referralApplication)
      .where(and(eq(referralApplication.id, id), eq(referralApplication.status, "pendiente")))
      .for("update");
    if (!application) throw new ServiceError("no_encontrado", "La solicitud ya se revisó.");

    let created: Awaited<ReturnType<typeof createInvitation>> | undefined;
    if (approved) {
      await requireOpenTerms(tx);
      const [user] = await tx
        .select({ id: authUser.id, blockedAt: authUser.blockedAt })
        .from(authUser)
        .where(eq(authUser.email, application.email));
      if (!user) {
        created = await createInvitation(tx, { email: application.email, name: application.name, roles: ["referidor"] }, actor.userId);
      } else {
        if (user.id === actor.userId) throw new ServiceError("sin_permiso", "No puede aprobar su propia solicitud.");
        if (user.blockedAt) throw new ServiceError("conflicto", "Esa cuenta está bloqueada.");
        const roles = await tx.select({ role: userRole.role }).from(userRole).where(eq(userRole.userId, user.id));
        if (roles.some(({ role }) => isStaffRole(role))) {
          throw new ServiceError("conflicto", "Las personas del equipo no pueden ser referidoras mientras la empresa no lo defina.");
        }
        await tx.insert(userRole).values({ userId: user.id, role: "referidor" }).onConflictDoNothing();
      }
    }
    await tx
      .update(referralApplication)
      .set({ status: approved ? "aprobada" : "rechazada", reviewedBy: actor.userId, reviewedAt: sql`now()` })
      .where(eq(referralApplication.id, id));
    await audit(tx, actor.userId, approved ? "solicitud_aprobada" : "solicitud_rechazada", "solicitud_referidor", id);
    return created;
  });
  if (invitation) await deliverOrCancel(invitation);
  return { invited: invitation !== undefined };
}

/* ---------- Referidor ---------- */

/** Código legible y difícil de adivinar, sin letras que se confundan. */
function newCode() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const part = () => Array.from({ length: 4 }, () => alphabet[randomInt(alphabet.length)]).join("");
  return `TE-${part()}-${part()}`;
}

/** Lo que ve el referidor: sus datos, si aceptó las condiciones vigentes y sus prospectos. */
export async function getReferrerHome(actor: Actor) {
  return getDb().transaction(async (tx) => {
    await authorizeReferrer(tx, actor);
    const terms = await currentTerms(tx);
    const open = isOpen(terms);
    const [own] = await tx.select().from(referrer).where(eq(referrer.userId, actor.userId));
    const [accepted] =
      own && terms
        ? await tx
            .select({ at: referralAcceptance.acceptedAt })
            .from(referralAcceptance)
            .where(and(eq(referralAcceptance.userId, actor.userId), eq(referralAcceptance.termsId, terms.id)))
        : [];
    const leads = own
      ? await tx
          .select({
            id: referralLead.id,
            name: referralLead.name,
            status: referralLead.status,
            createdAt: referralLead.createdAt,
            updatedAt: referralLead.updatedAt,
            commissionStatus: referralCommission.status,
            commissionAmount: referralCommission.amount,
          })
          .from(referralLead)
          .leftJoin(referralCommission, eq(referralCommission.leadId, referralLead.id))
          .where(eq(referralLead.referrerId, actor.userId))
          .orderBy(desc(referralLead.createdAt))
      : [];
    return {
      open,
      terms: open ? await getProgram() : undefined,
      code: own?.code,
      acceptedCurrent: accepted !== undefined,
      leads: leads.map(({ commissionStatus, commissionAmount, ...lead }) => ({
        ...lead,
        // El valor solo se muestra cuando la comisión está aprobada.
        commission:
          commissionStatus && visibleCommission(commissionStatus)
            ? { status: commissionStatus, amount: commissionAmount ?? 0 }
            : undefined,
      })),
    };
  });
}

/** Acepta la versión vigente. La primera vez, crea el código. */
export async function acceptTerms(actor: Actor, termsId: string) {
  await getDb().transaction(async (tx) => {
    await authorizeReferrer(tx, actor);
    const terms = await requireOpenTerms(tx);
    if (terms.id !== termsId) {
      throw new ServiceError("conflicto", "Las condiciones cambiaron. Recargue la página y léalas de nuevo.");
    }
    const [own] = await tx.select().from(referrer).where(eq(referrer.userId, actor.userId));
    if (!own) await tx.insert(referrer).values({ userId: actor.userId, code: newCode() });
    const [accepted] = await tx
      .insert(referralAcceptance)
      .values({ userId: actor.userId, termsId: terms.id })
      .onConflictDoNothing()
      .returning({ at: referralAcceptance.acceptedAt });
    if (accepted) await audit(tx, actor.userId, "condiciones_aceptadas", "referidor", actor.userId, { version: terms.number });
  });
}

const LEADS_PER_DAY = 20;

/**
 * Registra un prospecto. Si otro activo tiene la misma identificación, queda
 * en revisión y el referidor no se entera de quién lo recomendó ni de si ya es
 * cliente. Dos registros al mismo tiempo pasan de uno en uno.
 */
export async function registerLead(actor: Actor, input: LeadInput) {
  const data = leadSchema.parse(input);
  const { lead, recipients } = await getDb().transaction(async (tx) => {
    await authorizeReferrer(tx, actor);
    const terms = await requireOpenTerms(tx);
    const [accepted] = await tx
      .select({ at: referralAcceptance.acceptedAt })
      .from(referralAcceptance)
      .where(and(eq(referralAcceptance.userId, actor.userId), eq(referralAcceptance.termsId, terms.id)));
    if (!accepted) throw new ServiceError("conflicto", "Primero acepte las condiciones vigentes.");
    if (!(await consumeLimit(`referidos-prospecto:${actor.userId}`, LEADS_PER_DAY, 24 * 60 * 60 * 1000))) {
      throw new ServiceError("demasiados_intentos", "Llegó al límite de recomendaciones de hoy.");
    }

    // Mismo turno para la misma identificación, en todos los servidores.
    await tx.execute(sql`select pg_advisory_xact_lock(730004, hashtext(${data.document}))`);
    const [existing] = await tx
      .select({ id: referralLead.id })
      .from(referralLead)
      .where(
        and(
          eq(referralLead.document, data.document),
          isNull(referralLead.duplicateOf),
          inArray(referralLead.status, [...activeLeadStatuses]),
        ),
      );
    const status: LeadStatus = existing ? "en_revision" : "recibido";
    const [created] = await tx
      .insert(referralLead)
      .values({
        referrerId: actor.userId,
        registeredTermsId: terms.id,
        name: data.name,
        document: data.document,
        contactName: data.contactName,
        phone: data.phone,
        email: data.email || null,
        city: data.city,
        notes: data.notes || null,
        status,
        duplicateOf: existing?.id ?? null,
      })
      .returning({ id: referralLead.id });
    await tx.insert(referralLeadEvent).values({
      leadId: created.id,
      authorId: actor.userId,
      status,
      note: existing ? "Otro prospecto activo tiene la misma identificación." : null,
    });
    await audit(tx, actor.userId, "prospecto_registrado", "prospecto", created.id, { duplicado: Boolean(existing) });
    return { lead: created, recipients: await commercialEmails(tx) };
  });
  await notify(recipients, {
    subject: "Nueva recomendación en el programa de referidos",
    lines: ["Un referidor registró un prospecto. Ingrese al panel para revisarlo."],
    action: { label: "Ver el prospecto", path: `/admin/referidos/${lead.id}` },
  });
  return { id: lead.id };
}

/** El referidor puede retirar su recomendación mientras no se haya aceptado. */
export async function withdrawLead(actor: Actor, leadId: string) {
  await getDb().transaction(async (tx) => {
    await authorizeReferrer(tx, actor);
    const [lead] = await tx
      .select()
      .from(referralLead)
      .where(and(eq(referralLead.id, requireId(leadId)), eq(referralLead.referrerId, actor.userId)))
      .for("update");
    if (!lead) throw notFound();
    if (lead.status !== "recibido" && lead.status !== "en_revision") {
      throw new ServiceError("conflicto", "Ya no se puede retirar. Comuníquese con Team Energy.");
    }
    await tx
      .update(referralLead)
      .set({ status: "retirado", version: sql`${referralLead.version} + 1`, updatedAt: sql`now()` })
      .where(eq(referralLead.id, lead.id));
    await tx.insert(referralLeadEvent).values({ leadId: lead.id, authorId: actor.userId, status: "retirado" });
    await audit(tx, actor.userId, "prospecto_retirado", "prospecto", lead.id);
  });
}

/* ---------- Equipo comercial ---------- */

export async function listLeads(actor: Actor, view: "activos" | "cerrados") {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "referidos.gestionar");
    const statuses = view === "activos" ? activeLeadStatuses : leadStatuses.filter((status) => !activeLeadStatuses.includes(status));
    return tx
      .select({
        id: referralLead.id,
        name: referralLead.name,
        status: referralLead.status,
        duplicate: sql<boolean>`${referralLead.duplicateOf} is not null`,
        updatedAt: referralLead.updatedAt,
        referrer: authUser.name,
      })
      .from(referralLead)
      .innerJoin(authUser, eq(authUser.id, referralLead.referrerId))
      .where(inArray(referralLead.status, [...statuses]))
      .orderBy(desc(referralLead.updatedAt))
      .limit(300);
  });
}

export async function getLead(actor: Actor, leadId: string) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "referidos.gestionar");
    const [row] = await tx
      .select({ lead: referralLead, referrerName: authUser.name, referrerEmail: authUser.email, code: referrer.code })
      .from(referralLead)
      .innerJoin(authUser, eq(authUser.id, referralLead.referrerId))
      .innerJoin(referrer, eq(referrer.userId, referralLead.referrerId))
      .where(eq(referralLead.id, requireId(leadId)));
    if (!row) throw notFound();
    const { lead } = row;

    // Posibles duplicados: la misma identificación (también sin el dígito de verificación), teléfono o correo.
    const shortDocument = lead.document.slice(0, -1);
    const matches = await tx
      .select({
        id: referralLead.id,
        name: referralLead.name,
        status: referralLead.status,
        document: referralLead.document,
        phone: referralLead.phone,
        email: referralLead.email,
        createdAt: referralLead.createdAt,
      })
      .from(referralLead)
      .where(
        and(
          ne(referralLead.id, lead.id),
          or(
            eq(referralLead.document, lead.document),
            eq(referralLead.document, shortDocument),
            sql`left(${referralLead.document}, -1) = ${lead.document}`,
            eq(referralLead.phone, lead.phone),
            lead.email ? eq(referralLead.email, lead.email) : sql`false`,
          ),
        ),
      )
      .orderBy(asc(referralLead.createdAt));
    const events = await tx
      .select({ id: referralLeadEvent.id, status: referralLeadEvent.status, note: referralLeadEvent.note, createdAt: referralLeadEvent.createdAt, author: authUser.name })
      .from(referralLeadEvent)
      .innerJoin(authUser, eq(authUser.id, referralLeadEvent.authorId))
      .where(eq(referralLeadEvent.leadId, lead.id))
      .orderBy(asc(referralLeadEvent.id));
    const terms = await currentTerms(tx);
    const applied = lead.appliedTermsId
      ? (await tx.select({ number: referralTerms.number }).from(referralTerms).where(eq(referralTerms.id, lead.appliedTermsId)))[0]
      : undefined;
    return {
      ...lead,
      referrerName: row.referrerName,
      referrerEmail: row.referrerEmail,
      code: row.code,
      appliedTermsNumber: applied?.number,
      currentTerms: terms && isOpen(terms) ? { number: terms.number, example: terms.example } : undefined,
      matches: matches.map((match) => ({
        ...match,
        reasons: [
          match.document === lead.document && "misma identificación",
          match.document !== lead.document && (match.document === shortDocument || match.document.slice(0, -1) === lead.document) && "identificación parecida (dígito de verificación)",
          match.phone === lead.phone && "mismo teléfono",
          lead.email && match.email === lead.email && "mismo correo",
        ].filter(Boolean) as string[],
      })),
      events,
    };
  });
}

const leadChangeSchema = z.strictObject({
  status: z.enum(leadStatuses),
  note: z.string().trim().max(2000, "Use máximo 2.000 caracteres."),
  modality: z.union([z.literal(""), z.enum(leadModalities)]),
  modalityReason: z.string().trim().max(1000, "Use máximo 1.000 caracteres."),
});

export type LeadChange = z.input<typeof leadChangeSchema>;

/**
 * Cambia el estado de un prospecto. Al aceptarlo, se fija la modalidad y la
 * versión vigente de las condiciones: un cambio posterior no lo afecta.
 */
export async function updateLead(actor: Actor, leadId: string, version: number, input: LeadChange) {
  const change = leadChangeSchema.parse(input);
  const result = await getDb().transaction(async (tx) => {
    await authorize(tx, actor, "referidos.gestionar");
    const [lead] = await tx.select().from(referralLead).where(eq(referralLead.id, requireId(leadId))).for("update");
    if (!lead) throw notFound();
    if (lead.version !== version) {
      throw new ServiceError("conflicto", "Otra persona cambió este prospecto. Recargue la página para ver lo más reciente.");
    }
    if (!leadTransitions[lead.status].includes(change.status)) {
      throw new ServiceError("datos_invalidos", "Ese cambio de estado no está permitido.");
    }
    if (lead.referrerId === actor.userId) throw new ServiceError("sin_permiso", "No puede gestionar su propia recomendación.");

    const values: Partial<typeof referralLead.$inferInsert> = { status: change.status };
    if (change.status === "aceptado") {
      if (!change.modality || change.modalityReason.length < 10) {
        throw new ServiceError("datos_invalidos", "Elija la modalidad y explique el criterio con el que la eligió.");
      }
      const terms = await requireOpenTerms(tx);
      if (lead.duplicateOf) {
        const [original] = await tx
          .select({ status: referralLead.status })
          .from(referralLead)
          .where(eq(referralLead.id, lead.duplicateOf));
        if (original && activeLeadStatuses.includes(original.status)) {
          throw new ServiceError("conflicto", "El otro prospecto con esta identificación sigue activo. Resuelva primero el duplicado.");
        }
        values.duplicateOf = null;
      }
      Object.assign(values, { modality: change.modality, modalityReason: change.modalityReason, appliedTermsId: terms.id });
    }
    try {
      await tx
        .update(referralLead)
        .set({ ...values, version: sql`${referralLead.version} + 1`, updatedAt: sql`now()` })
        .where(eq(referralLead.id, lead.id));
    } catch (error) {
      if ((error as { cause?: { code?: string } }).cause?.code === "23505" || (error as { code?: string }).code === "23505") {
        throw new ServiceError("conflicto", "Otro prospecto activo tiene la misma identificación.");
      }
      throw error;
    }
    await tx.insert(referralLeadEvent).values({ leadId: lead.id, authorId: actor.userId, status: change.status, note: change.note || null });
    await audit(tx, actor.userId, "prospecto_actualizado", "prospecto", lead.id, { estado: change.status });
    const [owner] = await tx.select({ email: authUser.email }).from(authUser).where(and(eq(authUser.id, lead.referrerId), isNull(authUser.blockedAt)));
    return { owner };
  });
  if (result.owner) {
    await notify([result.owner.email], {
      subject: "Su recomendación cambió de estado",
      lines: ["Una de sus recomendaciones en el programa Gane con Team Energy tiene un estado nuevo."],
      action: { label: "Ver mis recomendaciones", path: "/referidos/panel" },
    });
  }
}

/* ---------- Condiciones ---------- */

export async function listTerms(actor: Actor) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "referidos.condiciones");
    return tx.select().from(referralTerms).orderBy(desc(referralTerms.number));
  });
}

/** Crea una versión en borrador. Su contenido ya no cambia. */
export async function createTerms(actor: Actor, input: TermsInput) {
  const data = termsSchema.parse(input);
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "referidos.condiciones", { confirmed: true });
    const [created] = await tx
      .insert(referralTerms)
      .values({ ...data, createdBy: actor.userId })
      .returning({ id: referralTerms.id, number: referralTerms.number });
    await audit(tx, actor.userId, "condiciones_creadas", "condiciones_referidos", created.id, { version: created.number, ficticia: data.example });
    return created;
  });
}

/** Publica una versión. La anterior queda retirada; los prospectos aceptados conservan la suya. */
export async function publishTerms(actor: Actor, termsId: string) {
  await getDb().transaction(async (tx) => {
    await authorize(tx, actor, "referidos.condiciones", { confirmed: true });
    await tx.execute(sql`select pg_advisory_xact_lock(730005)`);
    const [terms] = await tx.select().from(referralTerms).where(eq(referralTerms.id, requireId(termsId)));
    if (!terms) throw notFound();
    if (terms.status !== "borrador") throw new ServiceError("conflicto", "Solo se puede publicar un borrador.");
    await tx
      .update(referralTerms)
      .set({ status: "retirada", retiredAt: sql`now()` })
      .where(eq(referralTerms.status, "vigente"));
    await tx.update(referralTerms).set({ status: "vigente", publishedAt: sql`now()` }).where(eq(referralTerms.id, terms.id));
    await audit(tx, actor.userId, "condiciones_publicadas", "condiciones_referidos", terms.id, { version: terms.number });
  });
}

/** Retira la versión vigente: el programa se cierra hasta publicar otra. */
export async function retireTerms(actor: Actor, termsId: string) {
  await getDb().transaction(async (tx) => {
    await authorize(tx, actor, "referidos.condiciones", { confirmed: true });
    const [retired] = await tx
      .update(referralTerms)
      .set({ status: "retirada", retiredAt: sql`now()` })
      .where(and(eq(referralTerms.id, requireId(termsId)), eq(referralTerms.status, "vigente")))
      .returning({ id: referralTerms.id, number: referralTerms.number });
    if (!retired) throw new ServiceError("conflicto", "Esa versión no está vigente.");
    await audit(tx, actor.userId, "condiciones_retiradas", "condiciones_referidos", retired.id, { version: retired.number });
  });
}
