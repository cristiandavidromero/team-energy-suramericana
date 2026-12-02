import { timingSafeEqual } from "node:crypto";

import { connection } from "next/server";

import { raiseAlert } from "@/lib/server/alerts";
import { isPlatformConfigured } from "@/lib/server/db";
import { cleanupExpired } from "@/lib/server/maintenance";

const noStore = { "Cache-Control": "private, no-store" };

/** Compara sin revelar cuántos caracteres coinciden. */
function sameSecret(received: string, expected: string) {
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Limpieza diaria (vercel.json). Vercel la llama con `Authorization: Bearer
 * CRON_SECRET`; sin esa clave configurada, no hace nada.
 */
export async function GET(request: Request) {
  await connection();
  const secret = process.env.CRON_SECRET;
  if (!secret || !isPlatformConfigured()) {
    return Response.json({ error: { code: "no_disponible" } }, { status: 503, headers: noStore });
  }
  if (!sameSecret(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
    return Response.json({ error: { code: "sin_permiso" } }, { status: 401, headers: noStore });
  }
  try {
    return Response.json({ data: await cleanupExpired() }, { headers: noStore });
  } catch (error) {
    console.error("[limpieza] Falló la limpieza:", error instanceof Error ? error.message : "error");
    await raiseAlert("limpieza_fallida");
    return Response.json({ error: { code: "error_interno" } }, { status: 500, headers: noStore });
  }
}
