import "server-only";

import { sendAccountEmail } from "./account-email";

/** Enlace propio. Sale de la configuración, nunca del encabezado `Host`. */
export function siteLink(pathname: string) {
  const base = process.env.BETTER_AUTH_URL;
  if (!base) throw new Error("Falta BETTER_AUTH_URL");
  return new URL(pathname, base).toString();
}

type Notice = { subject: string; lines: string[]; action: { label: string; path: string } };

/**
 * Avisos del portal. Nunca llevan el contenido del caso ni datos del proyecto:
 * solo dicen que hay algo nuevo y dónde verlo. Si un envío falla, la acción ya
 * quedó guardada: el error se registra sin el correo de la persona.
 */
export async function notify(recipients: readonly string[], { subject, lines, action }: Notice) {
  const url = siteLink(action.path);
  for (const to of new Set(recipients)) {
    try {
      await sendAccountEmail({ to, subject, lines, action: { label: action.label, url } });
    } catch (error) {
      console.error("[aviso] No se pudo enviar un aviso:", error instanceof Error ? error.message : "error");
    }
  }
}
