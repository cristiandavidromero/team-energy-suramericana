import { headers } from "next/headers";
import { Resend } from "resend";

import { site } from "@/content/site";

import { rateLimit } from "./rate-limit";
import { isPlatformConfigured } from "./server/db";
import { clientIp, consumeLimit } from "./server/limits";

// Código común de los formularios del sitio (contacto y cursos). Solo se usa en el servidor.

const FORM_LIMIT = 5;
const FORM_WINDOW = 10 * 60 * 1000;

/**
 * Máximo 5 envíos cada 10 minutos por IP y por formulario. El conteo está en la
 * base, así que es el mismo en todos los servidores. Si la base no está
 * configurada o falla, se usa la memoria de este servidor para no perder solicitudes.
 */
export async function withinFormLimit(form: string) {
  const key = `formulario:${form}:${clientIp(await headers())}`;
  if (isPlatformConfigured()) {
    try {
      return await consumeLimit(key, FORM_LIMIT, FORM_WINDOW);
    } catch (error) {
      console.error("[formularios] No se pudo usar el límite de la base:", error);
    }
  }
  return rateLimit(key, FORM_LIMIT, FORM_WINDOW).ok;
}

/** Archivo adjunto; `content` va en base64. */
export type FormAttachment = { filename: string; content: string; contentType: string };

type FormEmail = {
  /** Nombre del formulario, para los registros. */
  form: string;
  subject: string;
  heading: string;
  replyTo: string;
  rows: [label: string, value: string | undefined][];
  attachments?: FormAttachment[];
};

/** Envía la solicitud al correo de la empresa con Resend. */
export async function sendFormEmail({ form, subject, heading, replyTo, rows, attachments = [] }: FormEmail) {
  const apiKey = process.env.RESEND_API_KEY;
  const filled = rows.filter((row): row is [string, string] => Boolean(row[1]));

  if (!apiKey) {
    if (process.env.NODE_ENV !== "production") {
      // En desarrollo, sin clave, se registra la solicitud en la consola.
      console.info(`[${form}] Solicitud recibida (sin RESEND_API_KEY, no se envió correo):`, {
        subject,
        ...Object.fromEntries(filled),
        // Solo nombres y tamaños: el contenido nunca va a los registros.
        adjuntos: attachments.map((a) => `${a.filename} (${a.contentType}, ${Buffer.byteLength(a.content, "base64")} bytes)`),
      });
      return;
    }
    throw new Error("Falta RESEND_API_KEY");
  }

  const text = filled.map(([label, value]) => `${label}: ${value}`).join("\n");
  const html = `<h2 style="font-family:Arial,sans-serif">${escapeHtml(heading)}</h2>
<table style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">
${filled
  .map(
    ([label, value]) =>
      `<tr><td style="padding:6px 12px 6px 0;color:#5a6478;vertical-align:top">${escapeHtml(label)}</td><td style="padding:6px 0;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`,
  )
  .join("\n")}
</table>`;

  const { error } = await new Resend(apiKey).emails.send({
    from: process.env.CONTACT_FROM_EMAIL ?? "Sitio web TEAM ENERGY <onboarding@resend.dev>",
    to: process.env.CONTACT_TO_EMAIL ?? site.contact.email,
    replyTo,
    subject,
    text,
    html,
    attachments: attachments.length > 0 ? attachments : undefined,
  });

  if (error) throw new Error(error.message);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
