// Listas que también usa la base. Al agregar un valor, cree una migración. No
// cambie ni quite los que ya existen.

/** Registros de un proyecto privado. */
export const recordKinds = ["documento", "tramite", "certificacion", "equipo", "garantia", "foto", "mantenimiento"] as const;
export type RecordKind = (typeof recordKinds)[number];

/** `cuarentena`: todavía no se ha revisado y nadie lo puede abrir. */
export const fileStatuses = ["cuarentena", "disponible", "rechazado"] as const;
export type FileStatus = (typeof fileStatuses)[number];

/** Movimientos de pagos. Los ajustes pueden ser negativos. */
export const paymentKinds = ["valor_acordado", "ajuste", "pago"] as const;
export type PaymentKind = (typeof paymentKinds)[number];

export const caseCategories = ["falla", "consulta", "documentos", "mantenimiento", "otro"] as const;
export type CaseCategory = (typeof caseCategories)[number];

export const casePriorities = ["baja", "media", "alta"] as const;
export type CasePriority = (typeof casePriorities)[number];

export const caseStatuses = ["abierto", "en_proceso", "esperando_cliente", "resuelto", "cerrado"] as const;
export type CaseStatus = (typeof caseStatuses)[number];

/** `nota_interna` nunca la ve el cliente. Los demás son cambios del caso. */
export const caseEventKinds = ["mensaje", "nota_interna", "estado", "prioridad", "asignacion"] as const;
export type CaseEventKind = (typeof caseEventKinds)[number];

/* ---------- Referidos ---------- */

export const termsStatuses = ["borrador", "vigente", "retirada"] as const;
export type TermsStatus = (typeof termsStatuses)[number];

export const applicationStatuses = ["pendiente", "aprobada", "rechazada"] as const;
export type ApplicationStatus = (typeof applicationStatuses)[number];

export const leadStatuses = [
  "recibido",
  "en_revision",
  "aceptado",
  "en_gestion",
  "propuesta",
  "ganado",
  "perdido",
  "no_aceptado",
  "vencido",
  "retirado",
] as const;
export type LeadStatus = (typeof leadStatuses)[number];

/** El referidor no la elige: la decide Team Energy con criterios escritos. */
export const leadModalities = ["comercial", "gestionado"] as const;
export type LeadModality = (typeof leadModalities)[number];

export const commissionStatuses = [
  "pendiente",
  "causada",
  "en_aprobacion",
  "aprobada",
  "programada",
  "pagada",
  "no_procede",
  "anulada",
] as const;
export type CommissionStatus = (typeof commissionStatuses)[number];

export function isRecordKind(value: unknown): value is RecordKind {
  return (recordKinds as readonly unknown[]).includes(value);
}
