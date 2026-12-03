import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { and, desc, eq, gt, isNotNull, isNull, sql } from "drizzle-orm";
import { z } from "zod";

import { authAccount, authUser, invitation, organizationMember, userRole } from "@/db/schema";
import { passwordSchema } from "@/lib/password-policy";
import { isStaffRole, staffRoles, type Role } from "@/lib/roles";

import { authorize, type Actor } from "./access";
import { accountUrl, sendAccountEmail } from "./account-email";
import { recordAudit } from "./audit";
import { getAuth } from "./auth";
import { getDb, type Executor } from "./db";
import { ServiceError } from "./errors";
import { lockUserManagement } from "./user-lock";

const INVITATION_HOURS = 72;

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Escriba un correo válido.")),
  name: z.string().trim().min(2, "Escriba el nombre.").max(80, "Use máximo 80 caracteres."),
  roles: z
    .array(z.enum(staffRoles, "Elija roles del equipo."))
    .min(1, "Elija al menos un rol.")
    .transform((roles) => [...new Set(roles)]),
});

export type InviteInput = z.input<typeof inviteSchema>;

export const acceptSchema = z.object({
  token: z.string().min(20).max(200),
  name: z.string().trim().min(2, "Escriba su nombre.").max(80, "Use máximo 80 caracteres."),
  password: passwordSchema,
});

const hashToken = (token: string) => createHash("sha256").update(token).digest("base64url");

const pending = and(isNull(invitation.acceptedAt), isNull(invitation.revokedAt));

type NewInvitation = {
  email: string;
  name: string;
  roles: Role[];
  /** Solo para clientes. La base exige que vaya con el rol "cliente" y sin otros. */
  organizationId?: string;
};

/** Se llama con `lockUserManagement` y el permiso ya comprobado. */
export async function createInvitation(tx: Executor, input: NewInvitation, invitedBy: string | null) {
  const [existing] = await tx.select({ id: authUser.id }).from(authUser).where(eq(authUser.email, input.email));
  if (existing) throw new ServiceError("conflicto", "Esa persona ya tiene una cuenta.");

  // Una invitación nueva reemplaza la anterior: el enlace viejo deja de servir.
  await tx
    .update(invitation)
    .set({ revokedAt: sql`now()` })
    .where(and(eq(invitation.email, input.email), pending));

  const token = randomBytes(32).toString("base64url");
  const [created] = await tx
    .insert(invitation)
    .values({
      email: input.email,
      name: input.name,
      roles: input.roles,
      organizationId: input.organizationId,
      tokenHash: hashToken(token),
      expiresAt: sql`now() + ${INVITATION_HOURS} * interval '1 hour'`,
      invitedBy,
    })
    .returning({ id: invitation.id });

  await recordAudit(tx, {
    actorId: invitedBy,
    action: "invitacion.creada",
    entityType: "invitacion",
    entityId: created.id,
    details: {
      correo: input.email,
      roles: input.roles,
      ...(input.organizationId ? { empresa: input.organizationId } : {}),
    },
  });
  return { id: created.id, token, email: input.email, staff: input.roles.some(isStaffRole) };
}

async function deliverInvitation({ email, token, staff }: { email: string; token: string; staff: boolean }) {
  await sendAccountEmail({
    to: email,
    subject: "Se creó su usuario en Team Energy",
    title: "Su usuario está listo",
    lines: [
      `Se creó su usuario en la plataforma de Team Energy con este correo: ${email}.`,
      // Solo el equipo usa la verificación en dos pasos; clientes y referidores entran con correo y contraseña.
      staff
        ? "Para empezar, cree su contraseña con el botón. Después activará la verificación en dos pasos con una aplicación en su celular."
        : "Para empezar, cree su contraseña con el botón. Después entre con su correo y esa contraseña.",
    ],
    action: { label: "Crear mi contraseña", url: accountUrl("/acceso/invitacion", token) },
    note: `El enlace es personal, vence en ${INVITATION_HOURS} horas y solo se puede usar una vez. No lo comparta.`,
  });
}

/** Invita a una persona del equipo. Requiere haber confirmado la identidad. */
export async function inviteUser(actor: Actor, input: InviteInput) {
  const data = inviteSchema.parse(input);
  const created = await getDb().transaction(async (tx) => {
    await lockUserManagement(tx);
    await authorize(tx, actor, "usuarios.gestionar");
    await rejectClientEmail(tx, data.email);
    return createInvitation(tx, data, actor.userId);
  });
  await deliverOrCancel(created);
}

/**
 * Un correo de cliente no se convierte en usuario del equipo desde «Crear usuario»:
 * los clientes entran solo con correo y contraseña, y su acceso se maneja en
 * la pestaña «Acceso del cliente» de cada proyecto.
 */
async function rejectClientEmail(tx: Executor, email: string) {
  const [client] = await tx
    .select({ id: authUser.id })
    .from(authUser)
    .innerJoin(userRole, and(eq(userRole.userId, authUser.id), eq(userRole.role, "cliente")))
    .where(eq(authUser.email, email));
  const [pendingClient] = await tx
    .select({ id: invitation.id })
    .from(invitation)
    .where(
      and(eq(invitation.email, email), pending, gt(invitation.expiresAt, sql`now()`), isNotNull(invitation.organizationId)),
    );
  if (client || pendingClient) {
    throw new ServiceError(
      "conflicto",
      "Ese correo es de un cliente. Los clientes no se crean aquí: su acceso se da en la pestaña Acceso del cliente de su proyecto.",
    );
  }
}

/** Envía el enlace. Si falla, anula la invitación y lo informa. */
export async function deliverOrCancel(created: Awaited<ReturnType<typeof createInvitation>>) {
  try {
    await deliverInvitation(created);
  } catch (error) {
    console.error("[invitaciones] No se pudo enviar el correo:", error);
    // Sin correo, nadie tiene el enlace: se anula para no dejarla pendiente.
    await getDb().transaction(async (tx) => {
      const [cancelled] = await tx
        .update(invitation)
        .set({ revokedAt: sql`now()` })
        .where(and(eq(invitation.id, created.id), pending))
        .returning({ id: invitation.id });
      if (!cancelled) return;
      await recordAudit(tx, {
        actorId: null,
        action: "invitacion.anulada",
        entityType: "invitacion",
        entityId: created.id,
        details: { motivo: "no se pudo enviar el correo" },
      });
    });
    throw new ServiceError("no_disponible", "No pudimos enviar el correo. La invitación se anuló; intente de nuevo.");
  }
}

/**
 * Invita al primer administrador. Solo se usa desde `npm run admin:invitar`, y
 * solo funciona si todavía no existe ninguno. Devuelve el enlace. También puede
 * editar, publicar y gestionar proyectos, porque nadie puede cambiar sus propios
 * roles después.
 */
export async function inviteFirstAdmin(input: { email: string; name: string }) {
  const data = inviteSchema.parse({ ...input, roles: ["administrador", "editor", "publicador", "gestor_proyectos"] });
  const created = await getDb().transaction(async (tx) => {
    await lockUserManagement(tx);
    const [admin] = await tx
      .select({ id: userRole.userId })
      .from(userRole)
      .where(eq(userRole.role, "administrador"))
      .limit(1);
    if (admin) {
      throw new ServiceError("conflicto", "Ya hay un administrador. Invite a los demás desde /admin/usuarios.");
    }
    return createInvitation(tx, data, null);
  });
  return accountUrl("/acceso/invitacion", created.token);
}

export async function listInvitations(actor: Actor) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "usuarios.ver");
    return tx
      .select({
        id: invitation.id,
        email: invitation.email,
        name: invitation.name,
        roles: invitation.roles,
        expiresAt: invitation.expiresAt,
        expired: sql<boolean>`${invitation.expiresAt} <= now()`,
      })
      .from(invitation)
      .where(pending)
      .orderBy(desc(invitation.createdAt));
  });
}

export async function revokeInvitation(actor: Actor, invitationId: string) {
  const id = z.uuid().safeParse(invitationId);
  if (!id.success) throw new ServiceError("no_encontrado", "La invitación no existe.");

  await getDb().transaction(async (tx) => {
    await lockUserManagement(tx);
    await authorize(tx, actor, "usuarios.gestionar");
    const [revoked] = await tx
      .update(invitation)
      .set({ revokedAt: sql`now()` })
      .where(and(eq(invitation.id, id.data), pending))
      .returning({ id: invitation.id });
    if (!revoked) throw new ServiceError("no_encontrado", "La invitación ya se usó o se anuló.");
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "invitacion.anulada",
      entityType: "invitacion",
      entityId: revoked.id,
    });
  });
}

export type InvitationStatus = { status: "valida"; email: string } | { status: "usada" } | { status: "no_valida" };

/**
 * Qué mostrar al abrir el enlace: el formulario solo si todavía sirve. Si el
 * usuario ya se creó con este enlace, se lleva a la persona al ingreso.
 */
export async function getInvitationStatus(token: string): Promise<InvitationStatus> {
  if (!token || token.length > 200) return { status: "no_valida" };
  const [found] = await getDb()
    .select({
      email: invitation.email,
      acceptedAt: invitation.acceptedAt,
      revokedAt: invitation.revokedAt,
      expiresAt: invitation.expiresAt,
    })
    .from(invitation)
    .where(eq(invitation.tokenHash, hashToken(token)));
  if (!found) return { status: "no_valida" };
  if (found.acceptedAt) return { status: "usada" };
  if (found.revokedAt || found.expiresAt.getTime() <= Date.now()) return { status: "no_valida" };
  return { status: "valida", email: found.email };
}

/** Crea la cuenta con el enlace de la invitación. Devuelve el correo para ingresar. */
export async function acceptInvitation(input: z.input<typeof acceptSchema>) {
  const data = acceptSchema.parse(input);
  const usable = and(eq(invitation.tokenHash, hashToken(data.token)), pending, gt(invitation.expiresAt, sql`now()`));
  const invalid = () =>
    new ServiceError("no_encontrado", "El enlace venció, ya se usó o se anuló. Si ya creó su contraseña, ingrese con ella; si no, pida al administrador que cree el usuario de nuevo.");

  // Se revisa antes de calcular el hash, que es lento a propósito.
  const [found] = await getDb().select({ id: invitation.id }).from(invitation).where(usable);
  if (!found) throw invalid();

  const passwordHash = await (await getAuth().$context).password.hash(data.password);

  return getDb().transaction(async (tx) => {
    await lockUserManagement(tx);
    // Marca la invitación y la lee en un solo paso: dos solicitudes simultáneas no la usan dos veces.
    const [accepted] = await tx
      .update(invitation)
      .set({ acceptedAt: sql`now()` })
      .where(usable)
      .returning({
        id: invitation.id,
        email: invitation.email,
        roles: invitation.roles,
        invitedBy: invitation.invitedBy,
        organizationId: invitation.organizationId,
      });
    if (!accepted) throw invalid();

    const userId = crypto.randomUUID();
    await tx.insert(authUser).values({
      id: userId,
      name: data.name,
      email: accepted.email,
      // Recibió el enlace en ese correo.
      emailVerified: true,
    });
    await tx.insert(authAccount).values({
      id: crypto.randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password: passwordHash,
    });
    await tx.insert(userRole).values(accepted.roles.map((role) => ({ userId, role })));
    // La empresa sale de la invitación guardada, nunca de lo que envía el navegador.
    if (accepted.organizationId) {
      await tx.insert(organizationMember).values({ organizationId: accepted.organizationId, userId });
    }
    await recordAudit(tx, {
      actorId: userId,
      action: "invitacion.aceptada",
      entityType: "usuario",
      entityId: userId,
      details: {
        invitacion: accepted.id,
        roles: accepted.roles,
        invitadoPor: accepted.invitedBy,
        ...(accepted.organizationId ? { empresa: accepted.organizationId } : {}),
      },
    });
    return { email: accepted.email };
  });
}
