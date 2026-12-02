import { z } from "zod";

import {
  caseCategories,
  casePriorities,
  caseStatuses,
  type CaseCategory,
  type CasePriority,
  type CaseStatus,
} from "./kinds";

// Casos de soporte. Los tiempos de respuesta y el canal de emergencias los
// define la empresa (D13): el portal no promete ninguno.

export const caseCategoryLabel: Record<CaseCategory, string> = {
  falla: "Falla o alarma de un equipo",
  consulta: "Consulta",
  documentos: "Documentos o trámites",
  mantenimiento: "Mantenimiento",
  otro: "Otro tema",
};

export const casePriorityLabel: Record<CasePriority, string> = { baja: "Baja", media: "Media", alta: "Alta" };

export const caseStatusLabel: Record<CaseStatus, string> = {
  abierto: "Abierto",
  en_proceso: "En proceso",
  esperando_cliente: "Esperando su respuesta",
  resuelto: "Resuelto",
  cerrado: "Cerrado",
};

/** Lo mismo, para el equipo. */
export const caseStatusStaffLabel: Record<CaseStatus, string> = {
  ...caseStatusLabel,
  esperando_cliente: "Esperando al cliente",
};

export const openStatuses: readonly CaseStatus[] = ["abierto", "en_proceso", "esperando_cliente"];

const message = z.string().trim().min(2, "Escriba el mensaje.").max(4000, "Use máximo 4.000 caracteres.");

export const newCaseSchema = z.strictObject({
  title: z.string().trim().min(4, "Escriba un título corto.").max(120, "Use máximo 120 caracteres."),
  category: z.enum(caseCategories, "Elija el tema."),
  body: message,
});

export const messageSchema = message;

export const caseChangeSchema = z.strictObject({
  status: z.enum(caseStatuses, "Elija el estado."),
  priority: z.enum(casePriorities, "Elija la prioridad."),
  /** Vacío: sin asignar. */
  assigneeId: z.string().max(100),
});

export type CaseChange = z.infer<typeof caseChangeSchema>;
