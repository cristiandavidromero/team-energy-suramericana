import "server-only";

import { allowedAuthRoutes, getAuth } from "./auth";
import { isPlatformConfigured } from "./db";

const PREFIX = "/api/auth";

/** Entrada de /api/auth: solo pasan las rutas de `allowedAuthRoutes`. */
export async function handleAuthRequest(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url);
  const route = pathname.startsWith(`${PREFIX}/`) ? pathname.slice(PREFIX.length) : "";

  if (!isPlatformConfigured() || !allowedAuthRoutes.has(`${request.method} ${route}`)) {
    return Response.json({ error: "No encontrado" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  // Todas las rutas permitidas son POST desde nuestras páginas. Better Auth
  // también revisa el origen, pero no siempre (por ejemplo, en las pruebas).
  if (request.headers.get("origin") !== new URL(process.env.BETTER_AUTH_URL ?? "").origin) {
    return Response.json({ error: "Origen no permitido" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  const response = await getAuth().handler(request);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
