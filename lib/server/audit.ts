import "server-only";

import { desc, eq, lt } from "drizzle-orm";

import { auditEvent, authUser } from "@/db/schema";

import { authorize, type Actor } from "./access";
import { getDb, type Executor } from "./db";

type AuditEntry = {
  /** Vacío cuando actúa el sistema. */
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  /** Nunca contraseñas, códigos, enlaces ni contenido de documentos. */
  details?: Record<string, unknown>;
};

/** Se llama dentro de la misma transacción del cambio: se guardan los dos o ninguno. */
export async function recordAudit(executor: Executor, entry: AuditEntry) {
  await executor.insert(auditEvent).values(entry);
}

export const AUDIT_PAGE_SIZE = 50;

/** Eventos del más reciente al más antiguo. `before` es el id del último que ya se mostró. */
export async function listAudit(actor: Actor, before?: number) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "auditoria.ver");
    const rows = await tx
      .select({
        id: auditEvent.id,
        occurredAt: auditEvent.occurredAt,
        actorId: auditEvent.actorId,
        actorName: authUser.name,
        action: auditEvent.action,
        entityType: auditEvent.entityType,
        entityId: auditEvent.entityId,
        details: auditEvent.details,
      })
      .from(auditEvent)
      .leftJoin(authUser, eq(authUser.id, auditEvent.actorId))
      .where(before === undefined ? undefined : lt(auditEvent.id, before))
      .orderBy(desc(auditEvent.id))
      .limit(AUDIT_PAGE_SIZE + 1);

    const events = rows.slice(0, AUDIT_PAGE_SIZE);
    return { events, next: rows.length > AUDIT_PAGE_SIZE ? events[events.length - 1].id : undefined };
  });
}
