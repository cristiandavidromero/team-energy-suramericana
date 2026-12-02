"use server";

import {
  contactSchema,
  sectors,
  type ContactField,
  type ContactFormState,
  type ContactInput,
} from "@/lib/contact-schema";
import { sendFormEmail, withinFormLimit, type FormAttachment } from "@/lib/form-email";
import { readBills } from "@/lib/read-bills";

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

  const values = Object.fromEntries(
    FIELDS.map((f) => [f, String(formData.get(f) ?? "")]),
  ) as Record<ContactField, string>;

  if (!(await withinFormLimit("contacto"))) {
    return {
      status: "error",
      message:
        "Recibimos varias solicitudes seguidas desde su conexión. Espere unos minutos o escríbanos por WhatsApp.",
      values,
      submittedAt,
    };
  }

  const parsed = contactSchema.safeParse(values);
  const bills = await readBills(formData);
  if (!parsed.success || !bills.ok) {
    const fieldErrors: ContactFormState["fieldErrors"] = {};
    if (!bills.ok) fieldErrors.factura = bills.error;
    for (const issue of parsed.error?.issues ?? []) {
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
    await deliver(parsed.data, bills.attachments);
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

async function deliver(data: ContactInput, attachments: FormAttachment[]) {
  const sector = sectors.find((s) => s.value === data.sector)?.label ?? data.sector;

  await sendFormEmail({
    form: "contacto",
    subject: `Evaluación energética: ${data.nombre}${data.empresa ? ` (${data.empresa})` : ""}`,
    heading: "Nueva solicitud de evaluación energética",
    replyTo: data.correo,
    rows: [
      ["Nombre", data.nombre],
      ["Empresa", data.empresa],
      ["Tipo de proyecto", sector],
      ["Ciudad", data.ciudad],
      ["Consumo o factura mensual", data.consumo],
      ["Teléfono", data.telefono],
      ["Correo", data.correo],
      ["Mensaje", data.mensaje],
      ["Archivos de la factura", attachments.length > 0 ? String(attachments.length) : undefined],
    ],
    attachments,
  });
}
