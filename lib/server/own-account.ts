import "server-only";

import { and, desc, eq, gt, ne, sql } from "drizzle-orm";

import { authSession } from "@/db/schema";

import { authorize, type Actor } from "./access";
import { recordAudit } from "./audit";
import { getAuth } from "./auth";
import { getDb } from "./db";
import { ServiceError } from "./errors";
import { consumeLimit, resetLimit } from "./limits";

/** Sesiones abiertas de la propia cuenta, sin sus claves. */
export async function listOwnSessions(actor: Actor) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "panel.entrar");
    const rows = await tx
      .select({
        id: authSession.id,
        createdAt: authSession.createdAt,
        updatedAt: authSession.updatedAt,
        userAgent: authSession.userAgent,
      })
      .from(authSession)
      .where(and(eq(authSession.userId, actor.userId), gt(authSession.expiresAt, sql`now()`)))
      .orderBy(desc(authSession.updatedAt));
    return rows.map((row) => ({ ...row, current: row.id === actor.sessionId }));
  });
}

/** Cierra las demás sesiones de la propia cuenta. */
export async function closeOtherSessions(actor: Actor) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "panel.entrar");
    const closed = await tx
      .delete(authSession)
      .where(and(eq(authSession.userId, actor.userId), ne(authSession.id, actor.sessionId)))
      .returning({ id: authSession.id });
    if (closed.length > 0) {
      await recordAudit(tx, {
        actorId: actor.userId,
        action: "sesiones.cerradas",
        entityType: "usuario",
        entityId: actor.userId,
        details: { cantidad: closed.length },
      });
    }
    return closed.length;
  });
}

/**
 * Confirma la identidad con un código de la aplicación antes de una acción
 * delicada. `headers` debe ser de la misma solicitud que `actor`.
 */
export async function confirmIdentity(actor: Actor, headers: Headers, code: string) {
  await authorize(getDb(), actor, "panel.entrar");

  // Las llamadas internas a Better Auth no tienen límite: este es por usuario.
  const key = `confirmar:${actor.userId}`;
  if (!(await consumeLimit(key, 5, 15 * 60 * 1000))) {
    throw new ServiceError("demasiados_intentos", "Demasiados intentos. Espere 15 minutos.");
  }
  if (!/^\d{6}$/.test(code)) throw new ServiceError("datos_invalidos", "Escriba los 6 números del código.");

  const session = await getAuth().api.getSession({ headers });
  if (session?.session.id !== actor.sessionId) {
    throw new ServiceError("sin_sesion", "Su sesión terminó. Ingrese de nuevo.");
  }
  try {
    await getAuth().api.verifyTOTP({ headers, body: { code } });
  } catch {
    throw new ServiceError("datos_invalidos", "El código no es correcto o ya venció.");
  }

  await getDb().transaction(async (tx) => {
    await authorize(tx, actor, "panel.entrar");
    await tx
      .update(authSession)
      .set({ confirmedAt: sql`now()` })
      .where(and(eq(authSession.id, actor.sessionId), eq(authSession.userId, actor.userId)));
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "identidad.confirmada",
      entityType: "usuario",
      entityId: actor.userId,
    });
  });
  await resetLimit(key);
}
