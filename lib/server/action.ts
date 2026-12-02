import "server-only";

import { z } from "zod";

import { alertUnexpected, noteDenied } from "./alerts";
import { ServiceError, type ServiceErrorCode } from "./errors";

export type ActionResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; code: ServiceErrorCode | "error"; message: string };

/**
 * Convierte los errores esperados en un mensaje para la persona. Los
 * inesperados quedan en los registros y no muestran detalles.
 */
export async function toActionResult<T>(run: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await run() };
  } catch (error) {
    if (error instanceof ServiceError) {
      await noteDenied(error);
      return { ok: false, code: error.code, message: error.message };
    }
    if (error instanceof z.ZodError) {
      return { ok: false, code: "datos_invalidos", message: error.issues[0]?.message ?? "Revise los datos." };
    }
    console.error("[accion] Error inesperado:", error);
    await alertUnexpected("acción del panel o del portal", error);
    return { ok: false, code: "error", message: "Ocurrió un error. Intente de nuevo." };
  }
}
