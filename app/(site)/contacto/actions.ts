"use server";

import { headers } from "next/headers";
import { Resend } from "resend";

import {
  contactSchema,
  sectors,
  type ContactField,
  type ContactFormState,
  type ContactInput,
} from "@/lib/contact-schema";
import { site } from "@/content/site";
import { rateLimit } from "@/lib/rate-limit";

const FIELDS = contactSchema.keyof().options as ContactField[];

export async function submitContact(
  _prev: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  const submittedAt = Date.now();

  // Honeypot: un humano no ve ni llena este campo.
  if (String(formData.get("website") ?? "").trim() !== "") {
    return { status: "success", submittedAt };
  }

  // Máximo 5 solicitudes cada 10 minutos por IP.
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`contacto:${ip}`, 5, 10 * 60 * 1000).ok) {
    return {
      status: "error",
      message:
        "Recibimos varias solicitudes seguidas desde su conexión. Espere unos minutos o escríbanos por WhatsApp.",
      submittedAt,
    };
  }

  const values = Object.fromEntries(
    FIELDS.map((f) => [f, String(formData.get(f) ?? "")]),
  ) as Record<ContactField, string>;

  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: ContactFormState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as ContactField;
      fieldErrors[key] ??= issue.message;
    }
    return {
      status: "error",
      message: "Revise los campos marcados para enviar la solicitud.",
      fieldErrors,
      values,
      submittedAt,
    };
  }

  try {
    await deliver(parsed.data);
    return { status: "success", submittedAt };
  } catch (error) {
    console.error("[contacto] No se pudo enviar la solicitud:", error);
    return {
      status: "error",
      message:
        "No pudimos enviar su solicitud en este momento. Intente de nuevo o escríbanos por WhatsApp.",
      values,
      submittedAt,
    };
  }
}

async function deliver(data: ContactInput) {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    if (process.env.NODE_ENV !== "production") {
      // En desarrollo, sin clave, se registra la solicitud en la consola.
      console.info("[contacto] Solicitud recibida (sin RESEND_API_KEY, no se envió correo):", data);
      return;
    }
    throw new Error("Falta RESEND_API_KEY");
  }

  const resend = new Resend(apiKey);
  const to = process.env.CONTACT_TO_EMAIL ?? site.contact.email;
  const from = process.env.CONTACT_FROM_EMAIL ?? "Sitio web TEAM ENERGY <onboarding@resend.dev>";
  const sector = sectors.find((s) => s.value === data.sector)?.label ?? data.sector;

  const rows: [string, string | undefined][] = [
    ["Nombre", data.nombre],
    ["Empresa", data.empresa],
    ["Tipo de proyecto", sector],
    ["Ciudad", data.ciudad],
    ["Consumo o factura mensual", data.consumo],
    ["Teléfono", data.telefono],
    ["Correo", data.correo],
    ["Mensaje", data.mensaje],
  ];

  const text = rows
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");

  const html = `<h2 style="font-family:Arial,sans-serif">Nueva solicitud de evaluación energética</h2>
<table style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">
${rows
  .filter(([, v]) => v)
  .map(
    ([k, v]) =>
      `<tr><td style="padding:6px 12px 6px 0;color:#5a6478;vertical-align:top">${escapeHtml(k)}</td><td style="padding:6px 0;white-space:pre-wrap">${escapeHtml(v!)}</td></tr>`,
  )
  .join("\n")}
</table>`;

  const { error } = await resend.emails.send({
    from,
    to,
    replyTo: data.correo,
    subject: `Evaluación energética: ${data.nombre}${data.empresa ? ` (${data.empresa})` : ""}`,
    text,
    html,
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
