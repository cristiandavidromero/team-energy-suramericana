import "server-only";

import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";

import {
  authAccount,
  authSession,
  authTwoFactor,
  authUser,
  clientProject,
  invitation,
  organizationMember,
  projectAssignment,
  supportCase,
  userRole,
} from "@/db/schema";
import { isStaffRole, staffRoles, type Role, type StaffRole } from "@/lib/roles";

import { authorize, type Actor } from "./access";
import { recordAudit } from "./audit";
import { getDb, type Executor } from "./db";
import { ServiceError } from "./errors";
import { lockUserManagement } from "./user-lock";

export async function listUsers(actor: Actor) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "usuarios.ver");
    const rows = await tx
      .select({
        id: authUser.id,
        name: authUser.name,
        email: authUser.email,
        twoFactorEnabled: authUser.twoFactorEnabled,
        blockedAt: authUser.blockedAt,
        role: userRole.role,
      })
      .from(authUser)
      .leftJoin(userRole, eq(userRole.userId, authUser.id))
      .where(isNull(authUser.deletedAt))
      .orderBy(asc(authUser.name), asc(authUser.id), asc(userRole.role));

    // Proyectos que ve cada cliente, por las empresas a las que pertenece.
    const memberships = await tx
      .select({ userId: organizationMember.userId, project: clientProject.name })
      .from(organizationMember)
      .innerJoin(clientProject, eq(clientProject.organizationId, organizationMember.organizationId))
      .orderBy(asc(clientProject.name));

    const users = new Map<string, Omit<(typeof rows)[number], "role"> & { roles: Role[]; projects: string[] }>();
    for (const { role, ...user } of rows) {
      const entry = users.get(user.id) ?? { ...user, roles: [], projects: [] };
      if (role) entry.roles.push(role);
      users.set(user.id, entry);
    }
    for (const { userId, project } of memberships) users.get(userId)?.projects.push(project);
    return [...users.values()];
  });
}

/** Debe quedar al menos un administrador que pueda entrar: activo y con segundo factor. */
async function ensureActiveAdmin(tx: Executor) {
  const [admin] = await tx
    .select({ id: authUser.id })
    .from(userRole)
    .innerJoin(authUser, eq(authUser.id, userRole.userId))
    .where(
      and(
        eq(userRole.role, "administrador"),
        isNull(authUser.blockedAt),
        eq(authUser.twoFactorEnabled, true),
      ),
    )
    .limit(1);
  if (!admin) throw new ServiceError("conflicto", "Debe quedar al menos un administrador activo.");
}

/** Cambio delicado sobre otra persona: turno, permiso, identidad confirmada y nunca la propia cuenta. */
async function manageUser<T>(
  actor: Actor,
  userId: string,
  change: (tx: Executor, target: typeof authUser.$inferSelect) => Promise<T>,
) {
  return getDb().transaction(async (tx) => {
    await lockUserManagement(tx);
    // Sin pedir el código otra vez: la sesión del panel ya pasó por el segundo factor (pedido del usuario).
    await authorize(tx, actor, "usuarios.gestionar");
    if (userId === actor.userId) {
      throw new ServiceError("sin_permiso", "No puede cambiar su propio acceso. Pídaselo a otro administrador.");
    }
    const [target] = await tx
      .select()
      .from(authUser)
      .where(and(eq(authUser.id, userId), isNull(authUser.deletedAt)));
    if (!target) throw new ServiceError("no_encontrado", "La persona no existe.");

    const result = await change(tx, target);
    await ensureActiveAdmin(tx);
    return result;
  });
}

/** Anula las invitaciones pendientes de quien ya no puede invitar. */
async function revokeInvitationsFrom(tx: Executor, actorId: string, inviterId: string) {
  const revoked = await tx
    .update(invitation)
    .set({ revokedAt: sql`now()` })
    .where(
      and(eq(invitation.invitedBy, inviterId), isNull(invitation.acceptedAt), isNull(invitation.revokedAt)),
    )
    .returning({ id: invitation.id });
  for (const { id } of revoked) {
    await recordAudit(tx, {
      actorId,
      action: "invitacion.anulada",
      entityType: "invitacion",
      entityId: id,
      details: { motivo: "quien invitó perdió el acceso" },
    });
  }
}

const rolesSchema = z
  .array(z.enum(staffRoles, "Elija roles del equipo."))
  .transform((roles) => [...new Set(roles)]);

/** Cambia los roles internos. Los roles externos (cliente, referidor) no se tocan aquí. */
export async function setStaffRoles(actor: Actor, userId: string, input: StaffRole[]) {
  const roles = rolesSchema.parse(input);
  await manageUser(actor, userId, async (tx, target) => {
    const current = (await tx.select().from(userRole).where(eq(userRole.userId, target.id))).map((r) => r.role);
    const before = current.filter(isStaffRole);
    if (roles.length === 0 && current.every(isStaffRole)) {
      throw new ServiceError(
        "datos_invalidos",
        "Una cuenta debe tener al menos un rol. Si ya no necesita acceso, use Eliminar cuenta.",
      );
    }
    const removed = before.filter((role) => !roles.includes(role));
    const added = roles.filter((role) => !before.includes(role));
    if (removed.length === 0 && added.length === 0) return;

    for (const role of removed) {
      await tx.delete(userRole).where(and(eq(userRole.userId, target.id), eq(userRole.role, role)));
    }
    if (added.length > 0) {
      await tx.insert(userRole).values(added.map((role) => ({ userId: target.id, role })));
    }
    if (removed.includes("administrador")) await revokeInvitationsFrom(tx, actor.userId, target.id);
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "usuario.roles_cambiados",
      entityType: "usuario",
      entityId: target.id,
      details: { antes: before, despues: roles },
    });
  });
}

/** Bloquea o reactiva una cuenta. Al bloquearla, sus sesiones se cierran de inmediato. */
export async function setUserBlocked(actor: Actor, userId: string, blocked: boolean) {
  await manageUser(actor, userId, async (tx, target) => {
    if (Boolean(target.blockedAt) === blocked) return;
    await tx
      .update(authUser)
      .set({ blockedAt: blocked ? sql`now()` : null, updatedAt: sql`now()` })
      .where(eq(authUser.id, target.id));
    if (blocked) {
      await tx.delete(authSession).where(eq(authSession.userId, target.id));
      await revokeInvitationsFrom(tx, actor.userId, target.id);
    }
    await recordAudit(tx, {
      actorId: actor.userId,
      action: blocked ? "usuario.bloqueado" : "usuario.reactivado",
      entityType: "usuario",
      entityId: target.id,
    });
  });
}

/**
 * Para quien perdió el celular y sus códigos. Cierra sus sesiones y, al volver
 * a ingresar, deberá activar el segundo factor. Antes hay que comprobar por
 * otro medio que la solicitud es de esa persona.
 */
export async function resetSecondFactor(actor: Actor, userId: string) {
  await manageUser(actor, userId, async (tx, target) => {
    await tx.delete(authTwoFactor).where(eq(authTwoFactor.userId, target.id));
    await tx
      .update(authUser)
      .set({ twoFactorEnabled: false, updatedAt: sql`now()` })
      .where(eq(authUser.id, target.id));
    await tx.delete(authSession).where(eq(authSession.userId, target.id));
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "usuario.segundo_factor_restablecido",
      entityType: "usuario",
      entityId: target.id,
    });
  });
}

/**
 * Elimina una cuenta. La fila queda, porque la auditoría, los pagos y el soporte
 * dicen quién hizo cada cosa, pero sin correo, contraseña, sesiones, roles,
 * empresas ni proyectos asignados. El correo queda libre para invitarlo de nuevo.
 */
export async function deleteUser(actor: Actor, userId: string) {
  await manageUser(actor, userId, (tx, target) => eraseAccount(tx, actor.userId, target));
}

/**
 * Quita a una cuenta el correo, la contraseña, las sesiones, los roles, las
 * empresas y los proyectos asignados. Se llama con el turno de usuarios tomado.
 */
export async function eraseAccount(
  tx: Executor,
  actorId: string,
  target: Pick<typeof authUser.$inferSelect, "id" | "name" | "email" | "blockedAt">,
  reason?: string,
) {
  const roles = (await tx.select().from(userRole).where(eq(userRole.userId, target.id))).map((r) => r.role);
  await tx.delete(authSession).where(eq(authSession.userId, target.id));
  await tx.delete(authTwoFactor).where(eq(authTwoFactor.userId, target.id));
  await tx.delete(authAccount).where(eq(authAccount.userId, target.id));
  await tx.delete(userRole).where(eq(userRole.userId, target.id));
  await tx.delete(organizationMember).where(eq(organizationMember.userId, target.id));
  await tx.delete(projectAssignment).where(eq(projectAssignment.userId, target.id));
  // Sus casos de soporte vuelven a quedar sin asignar.
  await tx
    .update(supportCase)
    .set({ assigneeId: null, version: sql`${supportCase.version} + 1`, updatedAt: sql`now()` })
    .where(eq(supportCase.assigneeId, target.id));
  await revokeInvitationsFrom(tx, actorId, target.id);
  await tx
    .update(invitation)
    .set({ revokedAt: sql`now()` })
    .where(and(eq(invitation.email, target.email), isNull(invitation.acceptedAt), isNull(invitation.revokedAt)));
  await tx
    .update(authUser)
    .set({
      email: `eliminada-${crypto.randomUUID()}@cuenta-eliminada.invalid`,
      emailVerified: false,
      image: null,
      twoFactorEnabled: false,
      blockedAt: target.blockedAt ?? sql`now()`,
      deletedAt: sql`now()`,
      updatedAt: sql`now()`,
    })
    .where(eq(authUser.id, target.id));
  await recordAudit(tx, {
    actorId,
    action: "usuario.eliminado",
    entityType: "usuario",
    entityId: target.id,
    details: { nombre: target.name, roles, ...(reason ? { motivo: reason } : {}) },
  });
}

/** Una cuenta sin ningún rol no sirve para nada: se elimina. Devuelve si la eliminó. */
export async function eraseIfRoleless(tx: Executor, actorId: string, userId: string, reason: string) {
  const [role] = await tx.select({ role: userRole.role }).from(userRole).where(eq(userRole.userId, userId)).limit(1);
  if (role) return false;
  const [target] = await tx
    .select()
    .from(authUser)
    .where(and(eq(authUser.id, userId), isNull(authUser.deletedAt)));
  if (!target) return false;
  await eraseAccount(tx, actorId, target, reason);
  return true;
}
