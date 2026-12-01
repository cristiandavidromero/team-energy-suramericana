import "server-only";

import { connection } from "next/server";

import type { Actor } from "./access";
import { ServiceError, type ServiceErrorCode } from "./errors";
import { requireActor } from "./session";

const statusByCode: Record<ServiceErrorCode, number> = {
  sin_sesion: 401,
  sin_permiso: 403,
  confirmar_identidad: 403,
  datos_invalidos: 400,
  no_encontrado: 404,
  conflicto: 409,
  demasiados_intentos: 429,
  no_disponible: 503,
};

/** Las respuestas privadas nunca se guardan en caché. */
const privateHeaders = { "Cache-Control": "private, no-store" };

/**
 * Base de las rutas de /api/v1: exige sesión, llama a un servicio y responde
 * siempre con el mismo formato. Los errores inesperados no muestran detalles.
 */
export async function handleApi(request: Request, run: (actor: Actor) => Promise<unknown>) {
  // Fuera del `try`: Next usa una excepción para no generar la respuesta al
  // compilar. Si se captura, guardaría un error como respuesta fija.
  await connection();
  try {
    const data = await run(await requireActor(request.headers));
    return Response.json({ data }, { headers: privateHeaders });
  } catch (error) {
    if (error instanceof ServiceError) {
      return Response.json(
        { error: { code: error.code, message: error.message } },
        { status: statusByCode[error.code], headers: privateHeaders },
      );
    }
    console.error("[api] Error inesperado:", error);
    return Response.json(
      { error: { code: "error_interno", message: "Ocurrió un error. Intente de nuevo." } },
      { status: 500, headers: privateHeaders },
    );
  }
}
