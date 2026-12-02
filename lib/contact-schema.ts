import { z } from "zod";

import type { BILL_FIELD } from "./bill-files";

export const sectors = [
  { value: "empresa", label: "Empresa" },
  { value: "finca", label: "Finca" },
  { value: "industria", label: "Industria" },
  { value: "entidad-publica", label: "Entidad pública" },
  { value: "otro", label: "Otro" },
] as const;

export type Sector = (typeof sectors)[number]["value"];

const sectorValues = sectors.map((s) => s.value) as [Sector, ...Sector[]];

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use máximo ${max} caracteres.`)
    .optional()
    .transform((v) => v || undefined);

export const contactSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "Escriba su nombre.")
    .max(80, "Use máximo 80 caracteres."),
  empresa: optionalText(100),
  sector: z.enum(sectorValues, { error: "Elija el tipo de proyecto." }),
  ciudad: z
    .string()
    .trim()
    .min(2, "Escriba la ciudad o el municipio del proyecto.")
    .max(60, "Use máximo 60 caracteres."),
  consumo: optionalText(80),
  telefono: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{7,20}$/, "Escriba un teléfono válido, por ejemplo 320 760 6785."),
  correo: z.string().trim().pipe(z.email("Escriba un correo válido, por ejemplo nombre@empresa.com.")),
  mensaje: optionalText(1500),
  autorizacion: z.literal("on", { error: "Debe autorizar el tratamiento de datos para enviar la solicitud." }),
});

export type ContactInput = z.infer<typeof contactSchema>;

export type ContactField = keyof ContactInput;

/** Campos que pueden tener un error: los de texto y las facturas adjuntas. */
export type ContactErrorField = ContactField | typeof BILL_FIELD;

export type ContactFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Partial<Record<ContactErrorField, string>>;
  /** Valores enviados, para no perderlos si hay errores. */
  values?: Partial<Record<ContactField, string>>;
  /** Cambia en cada envío para volver a montar el formulario con los valores. */
  submittedAt?: number;
};
