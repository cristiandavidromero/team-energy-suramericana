import "server-only";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { Resend } from "resend";

import { renderEmail, renderEmailText } from "@/lib/email-layout";

type AccountEmail = {
  to: string;
  subject: string;
  /** Título dentro del correo. Si falta, se usa el asunto. */
  title?: string;
  /** Párrafos del mensaje, sin HTML. */
  lines: string[];
  action: { label: string; url: string };
  /** Texto corto bajo el botón. */
  note?: string;
};

/** Enlace propio. Sale de la configuración, nunca del encabezado `Host`, que se puede falsificar. */
export function accountUrl(pathname: string, token: string) {
  const base = process.env.BETTER_AUTH_URL;
  if (!base) throw new Error("Falta BETTER_AUTH_URL");
  const url = new URL(pathname, base);
  // Después de # el código no llega al servidor, a los registros ni a otros sitios.
  url.hash = new URLSearchParams({ token }).toString();
  return url.toString();
}

/**
 * Correos de acceso: invitaciones y cambios de contraseña. En desarrollo y en
 * las pruebas se guardan en .local/correos (Git ignora esa carpeta). Nunca se
 * escriben en los registros, porque tienen enlaces de acceso.
 */
export async function sendAccountEmail({ to, subject, title = subject, lines, action, note }: AccountEmail) {
  if (process.env.NODE_ENV !== "production") {
    const folder = path.join(/* turbopackIgnore: true */ process.cwd(), ".local", "correos");
    await mkdir(folder, { recursive: true });
    const file = `${new Date().toISOString().replace(/[:.]/g, "-")}-${crypto.randomUUID().slice(0, 8)}.json`;
    await writeFile(path.join(folder, file), JSON.stringify({ to, subject, title, lines, action, note }, null, 2), {
      mode: 0o600,
    });
    return;
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.AUTH_FROM_EMAIL;
  // Sin un dominio verificado, Resend solo le escribe al dueño de la cuenta.
  if (!apiKey || !from) throw new Error("Faltan RESEND_API_KEY o AUTH_FROM_EMAIL");

  // AUTH_REPLY_TO_EMAIL: si la persona responde, la respuesta llega a un buzón que alguien lee.
  const replyTo = process.env.AUTH_REPLY_TO_EMAIL || undefined;
  const { error } = await new Resend(apiKey).emails.send({
    from,
    to,
    ...(replyTo ? { replyTo } : {}),
    subject,
    text: renderEmailText({ title, lines, action, note }),
    html: renderEmail({ title, lines, action, note }, siteBase()),
  });
  if (error) throw new Error(error.message);
}

/** Dirección del sitio para el logo: la misma de los enlaces. */
function siteBase() {
  const base = process.env.BETTER_AUTH_URL;
  if (!base) throw new Error("Falta BETTER_AUTH_URL");
  return base;
}
