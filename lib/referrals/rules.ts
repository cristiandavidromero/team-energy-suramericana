import { z } from "zod";

import type { CommissionStatus, LeadModality, LeadStatus } from "@/lib/portal/kinds";

// Reglas del programa de referidos. Los porcentajes y las condiciones salen de
// la versión vigente; mientras la empresa no las apruebe (D14), solo existen
// versiones ficticias, que únicamente funcionan en desarrollo.

/** Solo números: "900.123.456-7" → "9001234567". */
export const normalizeDocument = (value: string) => value.replace(/\D/g, "");

/** Celular colombiano de 10 dígitos, sin el indicativo 57. */
export function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("57") ? digits.slice(2) : digits;
}

const percent = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });

/** 200 puntos básicos → "2 %". */
export const formatRate = (basisPoints: number) => `${percent.format(basisPoints / 100)}\u00a0%`;

/** Base × porcentaje, redondeado al peso más cercano (las mitades hacia arriba). */
export function computeCommission(base: number, basisPoints: number) {
  return Number((BigInt(base) * BigInt(basisPoints) + BigInt(5000)) / BigInt(10000));
}

export const modalityLabel: Record<LeadModality, string> = {
  comercial: "Referido comercial",
  gestionado: "Negocio gestionado",
};

export const leadStatusLabel: Record<LeadStatus, string> = {
  recibido: "Recibido",
  en_revision: "En revisión",
  aceptado: "Aceptado",
  en_gestion: "En gestión",
  propuesta: "Propuesta enviada",
  ganado: "Ganado",
  perdido: "No se concretó",
  no_aceptado: "No aceptado",
  vencido: "Vencido",
  retirado: "Retirado",
};

/** Estados que todavía protegen la identificación del prospecto. */
export const activeLeadStatuses: readonly LeadStatus[] = ["recibido", "en_revision", "aceptado", "en_gestion", "propuesta", "ganado"];

/** Cambios que puede hacer el equipo comercial. */
export const leadTransitions: Record<LeadStatus, readonly LeadStatus[]> = {
  recibido: ["en_revision", "no_aceptado"],
  en_revision: ["aceptado", "no_aceptado"],
  aceptado: ["en_gestion", "perdido", "vencido"],
  en_gestion: ["propuesta", "perdido", "vencido"],
  propuesta: ["ganado", "perdido", "vencido"],
  ganado: [],
  perdido: [],
  no_aceptado: [],
  vencido: [],
  retirado: [],
};

export const commissionStatusLabel: Record<CommissionStatus, string> = {
  pendiente: "Pendiente",
  causada: "Causada",
  en_aprobacion: "En aprobación",
  aprobada: "Aprobada",
  programada: "Programada",
  pagada: "Pagada",
  no_procede: "No procede",
  anulada: "Anulada",
};

/** El referidor ve el valor solo desde que la comisión está aprobada. */
export const visibleCommission = (status: CommissionStatus) => ["aprobada", "programada", "pagada"].includes(status);

const text = (min: number, max: number, message: string) =>
  z.string().trim().min(min, message).max(max, `Use máximo ${max} caracteres.`);

export const applicationSchema = z.strictObject({
  name: text(3, 80, "Escriba su nombre completo."),
  email: z.string().trim().toLowerCase().pipe(z.email("Escriba un correo válido.")),
  phone: z
    .string()
    .transform(normalizePhone)
    .pipe(z.string().regex(/^\d{7,10}$/, "Escriba un teléfono válido.")),
  city: text(2, 80, "Escriba su ciudad o municipio."),
  message: z.string().trim().max(1000, "Use máximo 1.000 caracteres."),
  consent: z.literal(true, "Debe autorizar el tratamiento de sus datos."),
});

export const leadSchema = z.strictObject({
  name: text(2, 120, "Escriba el nombre de la empresa o de la persona."),
  document: z
    .string()
    .transform(normalizeDocument)
    .pipe(z.string().regex(/^\d{5,15}$/, "Escriba el NIT o el número de documento, sin letras.")),
  contactName: text(2, 80, "Escriba el nombre de la persona de contacto."),
  phone: z
    .string()
    .transform(normalizePhone)
    .pipe(z.string().regex(/^\d{7,10}$/, "Escriba un teléfono válido.")),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().pipe(z.email("Escriba un correo válido."))]),
  city: text(2, 80, "Escriba la ciudad o el municipio."),
  notes: z.string().trim().max(1000, "Use máximo 1.000 caracteres."),
  authorized: z.literal(true, "Confirme que la persona le autorizó a compartir sus datos."),
  notPublic: z.literal(true, "Por ahora no se aceptan entidades públicas."),
});

export type LeadInput = z.input<typeof leadSchema>;

export const termsSchema = z.strictObject({
  example: z.boolean(),
  title: text(3, 120, "Escriba el título."),
  commercialRate: z.number().int().min(1, "Revise el porcentaje.").max(5000, "Revise el porcentaje."),
  managedRate: z.number().int().min(1, "Revise el porcentaje.").max(5000, "Revise el porcentaje."),
  base: text(10, 2000, "Explique sobre qué valor se calcula."),
  causation: text(10, 2000, "Explique cuándo se causa la comisión."),
  payment: text(10, 2000, "Explique el plazo, los documentos y las retenciones."),
  participation: text(10, 2000, "Explique quién puede participar y las exclusiones."),
  protectionDays: z.number().int().min(1, "Revise los días.").max(3650, "Revise los días."),
  body: text(10, 20000, "Escriba las condiciones completas."),
});

export type TermsInput = z.input<typeof termsSchema>;
