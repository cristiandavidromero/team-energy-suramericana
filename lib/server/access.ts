import "server-only";

import { and, eq, gt, sql } from "drizzle-orm";

import { authSession, authUser, userRole } from "@/db/schema";
import { isStaffRole, permissionsFor, type Permission, type Role } from "@/lib/roles";

import type { Executor } from "./db";
import { ServiceError } from "./errors";

/** Quién pide la acción. Los roles no vienen aquí: siempre se leen de la base. */
export type Actor = { userId: string; sessionId: string };

/** Tiempo que dura la confirmación de identidad para acciones delicadas. */
export const CONFIRMATION_MINUTES = 10;

export type Access = {
  userId: string;
  sessionId: string;
  name: string;
  email: string;
  roles: Role[];
  permissions: ReadonlySet<Permission>;
  /** La sesión pasó por el segundo factor. */
  strong: boolean;
  /** Confirmó su identidad hace poco. */
  confirmed: boolean;
  /** Tiene activa la verificación en dos pasos. Para los clientes es opcional. */
  twoFactorEnabled: boolean;
  /**
   * Puede usar el portal. Solo con la contraseña, si no tiene roles del equipo
   * ni activó el segundo factor. En los demás casos, la sesión debe ser fuerte.
   */
  portal: boolean;
  /** Puede usar el área de referidos, con la misma regla del portal. */
  referrals: boolean;
};

/** Estado actual de la sesión, o `undefined` si venció, se cerró o la cuenta está bloqueada. */
export async function loadAccess(executor: Executor, actor: Actor): Promise<Access | undefined> {
  const rows = await executor
    .select({
      name: authUser.name,
      email: authUser.email,
      blockedAt: authUser.blockedAt,
      twoFactorEnabled: authUser.twoFactorEnabled,
      twoFactorAt: authSession.twoFactorAt,
      confirmed: sql<boolean>`coalesce(${authSession.confirmedAt} > now() - ${CONFIRMATION_MINUTES} * interval '1 minute', false)`,
      role: userRole.role,
    })
    .from(authSession)
    .innerJoin(authUser, eq(authUser.id, authSession.userId))
    .leftJoin(userRole, eq(userRole.userId, authUser.id))
    .where(
      and(
        eq(authSession.id, actor.sessionId),
        eq(authSession.userId, actor.userId),
        gt(authSession.expiresAt, sql`now()`),
      ),
    );

  const [first] = rows;
  if (!first || first.blockedAt) return undefined;

  const roles = rows.flatMap((row) => (row.role ? [row.role] : []));
  const permissions = permissionsFor(roles);
  const strong = first.twoFactorEnabled && first.twoFactorAt !== null;
  const passwordIsEnough = !first.twoFactorEnabled && !roles.some(isStaffRole);
  return {
    ...actor,
    name: first.name,
    email: first.email,
    roles,
    permissions,
    strong,
    confirmed: strong && first.confirmed,
    twoFactorEnabled: first.twoFactorEnabled,
    portal: permissions.has("portal.entrar") && (strong || passwordIsEnough),
    referrals: permissions.has("referidos.entrar") && (strong || passwordIsEnough),
  };
}

/**
 * Comprueba el permiso con los datos actuales de la base. Todos los servicios
 * empiezan con esta función, sin importar si los usa una página, una acción o la API.
 * Los permisos del equipo siempre exigen el segundo factor.
 */
export async function authorize(
  executor: Executor,
  actor: Actor,
  permission: Permission,
  options: { confirmed?: boolean } = {},
): Promise<Access> {
  const access = await loadAccess(executor, actor);
  if (!access) throw new ServiceError("sin_sesion", "Su sesión terminó. Ingrese de nuevo.");
  if (!access.strong || !access.permissions.has(permission)) {
    throw new ServiceError("sin_permiso", "No tiene permiso para hacer esto.", { deniedUserId: actor.userId });
  }
  if (options.confirmed && !access.confirmed) {
    throw new ServiceError("confirmar_identidad", "Confirme su identidad para continuar.");
  }
  return access;
}

/**
 * Igual que `authorize`, para el portal de clientes. Solo permite entrar: cada
 * servicio también comprueba que los datos sean de la empresa de la persona.
 */
export async function authorizePortal(executor: Executor, actor: Actor): Promise<Access> {
  const access = await loadAccess(executor, actor);
  if (!access) throw new ServiceError("sin_sesion", "Su sesión terminó. Ingrese de nuevo.");
  if (!access.portal) throw new ServiceError("sin_permiso", "No tiene permiso para hacer esto.", { deniedUserId: actor.userId });
  return access;
}

/** Igual que `authorizePortal`, para el área de referidos. Cada servicio filtra por la persona. */
export async function authorizeReferrer(executor: Executor, actor: Actor): Promise<Access> {
  const access = await loadAccess(executor, actor);
  if (!access) throw new ServiceError("sin_sesion", "Su sesión terminó. Ingrese de nuevo.");
  if (!access.referrals) throw new ServiceError("sin_permiso", "No tiene permiso para hacer esto.", { deniedUserId: actor.userId });
  return access;
}

/** Para la propia cuenta: personas del equipo, clientes y referidores. */
export async function authorizeAccount(executor: Executor, actor: Actor): Promise<Access> {
  const access = await loadAccess(executor, actor);
  if (!access) throw new ServiceError("sin_sesion", "Su sesión terminó. Ingrese de nuevo.");
  if (!access.portal && !access.referrals && !(access.strong && access.permissions.has("panel.entrar"))) {
    throw new ServiceError("sin_permiso", "No tiene permiso para hacer esto.", { deniedUserId: actor.userId });
  }
  return access;
}
