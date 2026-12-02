import type { Instrumentation } from "next";

/**
 * Errores inesperados de páginas, rutas y acciones que Next.js captura. Los que
 * ya atienden la API y las acciones (lib/server/api.ts y action.ts) no llegan aquí.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { alertUnexpected, routeName } = await import("./lib/server/alerts");
  await alertUnexpected(`${context.routeType} ${routeName(context.routePath)}`, error);
};
