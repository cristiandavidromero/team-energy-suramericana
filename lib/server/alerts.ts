import "server-only";

import { and, eq, isNull } from "drizzle-orm";

import { authUser, userRole } from "@/db/schema";

import { recordAudit } from "./audit";
import { getDb, isPlatformConfigured } from "./db";
import { ServiceError } from "./errors";
import { consumeLimit, countEvent } from "./limits";
import { notify } from "./notify";

// Alertas de la plataforma: errores inesperados y accesos sospechosos.
// - Cada alerta queda en la auditoría («Sistema») y en los registros de Vercel.
// - Los administradores reciben un correo como máximo una vez por hora por
//   tipo de alerta. El correo no lleva datos personales ni el texto del error:
//   solo dice qué pasó y remite a la auditoría.
// - Nunca interrumpe lo que estaba haciendo la persona: si algo falla, solo se
//   registra en la consola.

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

const alerts = {
  error_inesperado: {
    subject: "error inesperado en el sitio",
    line: "El sitio registró un error inesperado. Puede ser una falla pasajera o un problema que afecta a las personas.",
  },
  ingresos_fallidos: {
    subject: "muchos ingresos fallidos",
    line: "Hubo muchos intentos fallidos de ingreso en pocos minutos. Puede ser alguien probando contraseñas o códigos.",
  },
  accesos_denegados: {
    subject: "una cuenta intenta abrir datos ajenos",
    line: "Una cuenta intentó muchas veces abrir datos a los que no tiene acceso. Revise si debe suspenderla.",
  },
  limpieza_fallida: {
    subject: "la limpieza diaria falló",
    line: "La limpieza diaria de datos vencidos no se completó. Se intentará de nuevo mañana.",
  },
} as const;

export type AlertKind = keyof typeof alerts;

/** Intentos fallidos de ingreso de todas las cuentas que activan la alerta. */
export const LOGIN_FAILURES = { threshold: 25, windowMs: 15 * MINUTE };
/** Accesos negados de una misma cuenta que activan la alerta. */
export const DENIALS = { threshold: 20, windowMs: HOUR };

/** Evita repetir la misma alerta en este servidor, aunque la base no responda. */
const recent = new Map<string, number>();
const REPEAT_GAP = MINUTE;

type AlertOptions = {
  details?: Record<string, string | number>;
  /** La cuenta relacionada, si la hay. */
  userId?: string;
};

async function adminEmails() {
  const rows = await getDb()
    .selectDistinct({ email: authUser.email })
    .from(userRole)
    .innerJoin(authUser, eq(authUser.id, userRole.userId))
    .where(and(eq(userRole.role, "administrador"), isNull(authUser.blockedAt)));
  return rows.map((row) => row.email);
}

export async function raiseAlert(kind: AlertKind, { details = {}, userId }: AlertOptions = {}) {
  const key = `${kind}:${userId ?? ""}:${JSON.stringify(details)}`;
  const now = Date.now();
  if ((recent.get(key) ?? 0) > now - REPEAT_GAP) return;
  if (recent.size > 500) recent.clear();
  recent.set(key, now);

  console.error(`[alerta] ${kind}`, JSON.stringify({ ...details, ...(userId ? { usuario: userId } : {}) }));
  if (!isPlatformConfigured()) return;
  try {
    await recordAudit(getDb(), {
      actorId: null,
      action: `alerta.${kind}`,
      entityType: userId ? "usuario" : "sistema",
      entityId: userId ?? kind,
      details,
    });
    if (!(await consumeLimit(`alerta:${kind}`, 1, HOUR))) return;
    await notify(await adminEmails(), {
      subject: `Alerta de la plataforma: ${alerts[kind].subject}`,
      lines: [
        alerts[kind].line,
        "Los detalles están en la auditoría del panel. Este correo se envía como máximo una vez por hora para cada tipo de alerta.",
      ],
      action: { label: "Ver la auditoría", path: "/admin/auditoria" },
    });
  } catch (error) {
    console.error("[alerta] No se pudo registrar:", kind, error instanceof Error ? error.message : "error");
  }
}

/** Ruta sin identificadores, para agrupar los errores de una misma página. */
export const routeName = (pathname: string) =>
  pathname.replace(/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/gi, "[id]").slice(0, 200);

/** Error inesperado: se registra sin su texto, que podría tener datos personales. */
export async function alertUnexpected(origin: string, error: unknown) {
  const name = error instanceof Error ? error.name : typeof error;
  await raiseAlert("error_inesperado", { details: { origen: origin, tipo: name.slice(0, 60) } });
}

/** Suma un ingreso fallido (contraseña o código). Avisa al llegar al umbral. */
export async function noteLoginFailure() {
  if (!isPlatformConfigured()) return;
  try {
    const count = await countEvent("alerta:ingresos-fallidos", LOGIN_FAILURES.windowMs);
    if (count === LOGIN_FAILURES.threshold) {
      await raiseAlert("ingresos_fallidos", { details: { intentos: count, minutos: LOGIN_FAILURES.windowMs / MINUTE } });
    }
  } catch (error) {
    console.error("[alerta] No se pudo contar un ingreso fallido:", error instanceof Error ? error.message : "error");
  }
}

/**
 * Suma un acceso negado por los controles de permiso (los errores que llevan
 * `deniedUserId`). Se llama donde termina la solicitud, fuera de la transacción.
 */
export async function noteDenied(error: unknown) {
  if (!(error instanceof ServiceError) || !error.deniedUserId || !isPlatformConfigured()) return;
  const userId = error.deniedUserId;
  try {
    const count = await countEvent(`alerta:denegado:${userId}`, DENIALS.windowMs);
    if (count === DENIALS.threshold) {
      await raiseAlert("accesos_denegados", { userId, details: { intentos: count, minutos: DENIALS.windowMs / MINUTE } });
    }
  } catch (cause) {
    console.error("[alerta] No se pudo contar un acceso negado:", cause instanceof Error ? cause.message : "error");
  }
}
