import "server-only";

import { and, eq, lt } from "drizzle-orm";

import { authRateLimit, authSession, authVerification, projectFile, rateCounter } from "@/db/schema";

import { recordAudit } from "./audit";
import { getDb } from "./db";
import { removeStaleMediaQuarantine } from "./media-storage";
import { removePrivateFile, removeStaleQuarantine } from "./private-storage";

// Limpieza diaria de datos vencidos. No toca la auditoría, los historiales ni
// los datos de los clientes: solo lo que ya no sirve para nada.

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export type CleanupResult = {
  sessions: number;
  verifications: number;
  counters: number;
  stuckFiles: number;
  quarantine: number;
  mediaQuarantine: number;
};

/** Se puede ejecutar varias veces: lo que ya se borró no cuenta otra vez. */
export async function cleanupExpired(now = new Date()): Promise<CleanupResult> {
  const db = getDb();
  // Las sesiones vencidas se conservan un día, por si alguien revisa un problema reciente.
  const sessions = await db
    .delete(authSession)
    .where(lt(authSession.expiresAt, new Date(now.getTime() - DAY)))
    .returning({ id: authSession.id });
  const verifications = await db
    .delete(authVerification)
    .where(lt(authVerification.expiresAt, now))
    .returning({ id: authVerification.id });
  const counters = await db.delete(rateCounter).where(lt(rateCounter.resetAt, now)).returning({ key: rateCounter.key });
  const authCounters = await db
    .delete(authRateLimit)
    .where(lt(authRateLimit.lastRequest, now.getTime() - DAY))
    .returning({ id: authRateLimit.id });

  // Un archivo que sigue en cuarentena después de una hora no terminó su revisión
  // (por ejemplo, el servidor se detuvo): se rechaza y se borra su contenido.
  const stuck = await db
    .update(projectFile)
    .set({ status: "rechazado" })
    .where(and(eq(projectFile.status, "cuarentena"), lt(projectFile.createdAt, new Date(now.getTime() - HOUR))))
    .returning({ storage: projectFile.storage, key: projectFile.storageKey });
  for (const file of stuck) await removePrivateFile(file.storage, file.key).catch(() => {});

  // Subidas directas que nunca se terminaron.
  const quarantine = await removeStaleQuarantine(new Date(now.getTime() - DAY));
  const mediaQuarantine = await removeStaleMediaQuarantine(new Date(now.getTime() - DAY));

  const result = {
    sessions: sessions.length,
    verifications: verifications.length,
    counters: counters.length + authCounters.length,
    stuckFiles: stuck.length,
    quarantine,
    mediaQuarantine,
  };
  await recordAudit(db, {
    actorId: null,
    action: "sistema.limpieza",
    entityType: "sistema",
    // El día de la limpieza.
    entityId: now.toISOString().slice(0, 10),
    details: result,
  });
  return result;
}
