import "server-only";

import { createHmac } from "node:crypto";

import { eq, lt, sql } from "drizzle-orm";

import { rateCounter } from "@/db/schema";

import { getDb } from "./db";

/**
 * Dirección IP de quien hace la solicitud. En Vercel se usa su propio
 * encabezado, porque el cliente puede inventar `x-forwarded-for`.
 */
export function clientIp(headers: Headers) {
  const header = process.env.VERCEL ? "x-vercel-forwarded-for" : "x-forwarded-for";
  return headers.get(header)?.split(",")[0]?.trim() || "local";
}

/** La clave se guarda como HMAC: no quedan direcciones IP ni correos en la base. */
function hashKey(key: string) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("Falta BETTER_AUTH_SECRET");
  return createHmac("sha256", secret).update(`limite:${key}`).digest("base64url");
}

/**
 * Suma un intento y devuelve cuántos van en la ventana actual. Todo ocurre en
 * una sola instrucción, así que funciona con solicitudes simultáneas y varios servidores.
 */
export async function countEvent(key: string, windowMs: number) {
  const db = getDb();
  const nextReset = sql`now() + ${windowMs} * interval '1 millisecond'`;
  const [counter] = await db
    .insert(rateCounter)
    .values({ key: hashKey(key), count: 1, resetAt: nextReset })
    .onConflictDoUpdate({
      target: rateCounter.key,
      set: {
        count: sql`case when ${rateCounter.resetAt} <= now() then 1 else ${rateCounter.count} + 1 end`,
        resetAt: sql`case when ${rateCounter.resetAt} <= now() then ${nextReset} else ${rateCounter.resetAt} end`,
      },
    })
    .returning({ count: rateCounter.count });

  // Limpieza ocasional de los contadores vencidos.
  if (Math.random() < 0.01) await db.delete(rateCounter).where(lt(rateCounter.resetAt, sql`now()`));

  return counter.count;
}

/** Suma un intento y dice si sigue dentro del límite. */
export async function consumeLimit(key: string, limit: number, windowMs: number) {
  return (await countEvent(key, windowMs)) <= limit;
}

export async function resetLimit(key: string) {
  await getDb().delete(rateCounter).where(eq(rateCounter.key, hashKey(key)));
}
