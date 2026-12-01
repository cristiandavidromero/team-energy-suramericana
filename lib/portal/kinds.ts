// Listas que también usa la base. Al agregar un valor, cree una migración. No
// cambie ni quite los que ya existen.

/** Registros de un proyecto privado. */
export const recordKinds = ["documento", "tramite", "certificacion", "equipo", "garantia", "foto"] as const;
export type RecordKind = (typeof recordKinds)[number];

/** `cuarentena`: todavía no se ha revisado y nadie lo puede abrir. */
export const fileStatuses = ["cuarentena", "disponible", "rechazado"] as const;
export type FileStatus = (typeof fileStatuses)[number];

export function isRecordKind(value: unknown): value is RecordKind {
  return (recordKinds as readonly unknown[]).includes(value);
}
