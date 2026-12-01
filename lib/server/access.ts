import "server-only";

import { and, eq, gt, sql } from "drizzle-orm";

import { authSession, authUser, userRole } from "@/db/schema";
import { permissionsFor, type Permission, type Role } from "@/lib/roles";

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
  const strong = first.twoFactorEnabled && first.twoFactorAt !== null;
  return {
    ...actor,
    name: first.name,
    email: first.email,
    roles,
    permissions: permissionsFor(roles),
    strong,
    confirmed: strong && first.confirmed,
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
    throw new ServiceError("sin_permiso", "No tiene permiso para hacer esto.");
  }
  if (options.confirmed && !access.confirmed) {
    throw new ServiceError("confirmar_identidad", "Confirme su identidad para continuar.");
  }
  return access;
}
