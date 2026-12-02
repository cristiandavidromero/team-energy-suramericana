import "server-only";

import { connection } from "next/server";
import { z } from "zod";

import type { Actor } from "./access";
import { alertUnexpected, noteDenied, routeName } from "./alerts";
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

/** Los cambios solo se aceptan desde nuestras páginas, aunque la sesión sea válida. */
function isOwnOrigin(request: Request) {
  const base = process.env.BETTER_AUTH_URL;
  return base !== undefined && request.headers.get("origin") === new URL(base).origin;
}

/**
 * Base de las rutas de /api/v1: exige sesión, llama a un servicio y responde
 * siempre con el mismo formato. Los errores inesperados no muestran detalles.
 */
export async function handleApi(request: Request, run: (actor: Actor) => Promise<unknown>) {
  return handleApiResponse(request, async (actor) =>
    Response.json({ data: await run(actor) }, { headers: privateHeaders }),
  );
}

/** Igual, cuando la respuesta no es JSON, como un archivo. */
export async function handleApiResponse(request: Request, run: (actor: Actor) => Promise<Response>) {
  // Fuera del `try`: Next usa una excepción para no generar la respuesta al
  // compilar. Si se captura, guardaría un error como respuesta fija.
  await connection();
  try {
    if (request.method !== "GET" && !isOwnOrigin(request)) {
      throw new ServiceError("sin_permiso", "Origen no permitido.");
    }
    return await run(await requireActor(request.headers));
  } catch (error) {
    if (error instanceof ServiceError) {
      await noteDenied(error);
      return Response.json(
        { error: { code: error.code, message: error.message } },
        { status: statusByCode[error.code], headers: privateHeaders },
      );
    }
    if (error instanceof z.ZodError) {
      const message = error.issues[0]?.message ?? "Revise los datos.";
      return Response.json(
        { error: { code: "datos_invalidos", message } },
        { status: statusByCode.datos_invalidos, headers: privateHeaders },
      );
    }
    console.error("[api] Error inesperado:", error);
    await alertUnexpected(`api ${request.method} ${routeName(new URL(request.url).pathname)}`, error);
    return Response.json(
      { error: { code: "error_interno", message: "Ocurrió un error. Intente de nuevo." } },
      { status: 500, headers: privateHeaders },
    );
  }
}
