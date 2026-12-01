import "server-only";

import { z } from "zod";

import { ServiceError, type ServiceErrorCode } from "./errors";

export type ActionResult = { ok: true } | { ok: false; code: ServiceErrorCode | "error"; message: string };

/**
 * Convierte los errores esperados en un mensaje para la persona. Los
 * inesperados quedan en los registros y no muestran detalles.
 */
export async function toActionResult(run: () => Promise<unknown>): Promise<ActionResult> {
  try {
    await run();
    return { ok: true };
  } catch (error) {
    if (error instanceof ServiceError) return { ok: false, code: error.code, message: error.message };
    if (error instanceof z.ZodError) {
      return { ok: false, code: "datos_invalidos", message: error.issues[0]?.message ?? "Revise los datos." };
    }
    console.error("[accion] Error inesperado:", error);
    return { ok: false, code: "error", message: "Ocurrió un error. Intente de nuevo." };
  }
}
