import { choice, date, defineFields, line, list, number, paragraph } from "@/lib/cms/field-helpers";
import { findIssues, type AnyValues, type FieldIssue, type Fields, type Values } from "@/lib/cms/fields";

import { recordKinds, type RecordKind } from "./kinds";
import { optionLabel } from "./option-label";

// Datos privados de los proyectos de clientes. No tienen relación con los
// proyectos del portafolio público. Usan los mismos campos del CMS, pero nunca
// archivos de la biblioteca, porque esos son públicos.

/** Súbala cuando cambien los campos y convierta los datos anteriores. */
export const PORTAL_SCHEMA_VERSION = 1;

export const projectInfoFields = defineFields({
  estado: choice("Estado del proyecto", {
    por_iniciar: "Por iniciar",
    en_ejecucion: "En ejecución",
    suspendido: "Suspendido",
    entregado: "Entregado",
  }),
  resumen: paragraph("Descripción", 1000, { optional: true }),
  ubicacion: line("Municipio y departamento", 120, {
    optional: true,
    help: "No escriba la dirección exacta si el cliente no la necesita aquí.",
  }),
  potencia: number("Potencia", 0.01, 10_000_000, { optional: true }),
  unidad: choice("Unidad de la potencia", { kW: "kW", kWp: "kWp" }, {
    optional: true,
    help: "kWp: potencia de los paneles. kW: potencia de los inversores o de la planta.",
  }),
  caracteristicas: list(
    "Características técnicas",
    "Característica",
    { dato: line("Dato", 80), valor: line("Valor", 200) },
    { help: "Use solo datos comprobados.", maxItems: 40 },
  ),
});

export type ProjectInfo = Values<typeof projectInfoFields>;

// El tipo de documento se quitó (3 de diciembre de 2026): el tipo de archivo
// (PDF, Word…) lo dice el archivo mismo. Los datos viejos se convierten al leerlos.
const documentFields = defineFields({
  nombre: line("Nombre", 160),
  descripcion: paragraph("Descripción", 600, { optional: true }),
});

const procedureFields = defineFields({
  fecha: date("Fecha"),
  titulo: line("Qué pasó", 160),
  estado: choice("Estado del trámite", {
    radicado: "Radicado",
    en_revision: "En revisión",
    requiere_respuesta: "Requiere respuesta",
    aprobado: "Aprobado",
    rechazado: "Rechazado",
    otro: "Otro avance",
  }),
  radicado: line("Número de radicado", 80, { optional: true }),
  descripcion: paragraph("Detalles", 1000, { optional: true }),
});

const certificationFields = defineFields({
  nombre: line("Nombre", 160, { help: "Como aparece en el documento." }),
  estado: choice(
    "Estado",
    { pendiente: "Pendiente", en_tramite: "En trámite", emitida: "Emitida" },
    { help: "«Emitida» necesita la fecha y un soporte visible. El portal no declara que el proyecto cumpla una norma." },
  ),
  entidad: line("Quién la emite", 160, { optional: true }),
  emision: date("Fecha de emisión", { optional: true }),
  vencimiento: date("Fecha de vencimiento", { optional: true, help: "Déjela vacía si el documento no la indica." }),
});

const equipmentFields = defineFields({
  tipo: line("Equipo", 80, { help: "Por ejemplo: inversor o panel." }),
  marca: line("Marca", 80),
  modelo: line("Modelo", 120),
  cantidad: number("Cantidad", 1, 1_000_000, { integer: true }),
  seriales: paragraph("Seriales", 4000, { optional: true, help: "Escriba uno por línea." }),
});

const warrantyFields = defineFields({
  titulo: line("Qué cubre", 160),
  emisor: line("Quién la ofrece", 160),
  inicio: date("Desde"),
  fin: date("Hasta"),
  alcance: paragraph("Alcance", 2000, { help: "Debe coincidir con el documento." }),
  condiciones: paragraph("Condiciones", 4000, { help: "Debe coincidir con el documento." }),
});

const photoFields = defineFields({
  fecha: date("Fecha de la foto"),
  descripcion: line("Qué se ve en la foto", 250),
});

const maintenanceFields = defineFields({
  fecha: date("Fecha de la visita"),
  estado: choice("Estado", { programado: "Programada", realizado: "Realizada", cancelado: "Cancelada" }),
  tipo: choice("Tipo", { preventivo: "Preventivo", correctivo: "Correctivo", inspeccion: "Inspección" }),
  descripcion: paragraph("Qué se hizo o qué se hará", 2000),
  hallazgos: paragraph("Hallazgos y recomendaciones", 4000, {
    optional: true,
    help: "Deben coincidir con el informe de la visita.",
  }),
});

type RecordType<F extends Fields> = {
  name: string;
  plural: string;
  fields: F;
  title: (data: Values<F>) => string;
  /** Fecha para ordenar, del más reciente al más antiguo. Sin ella, se usa el nombre. */
  sortDate?: (data: Values<F>) => string;
  issues?: (data: Values<F>) => FieldIssue[];
  /** El cliente solo ve el registro si tiene un archivo visible. */
  needsFile: (data: Values<F>) => boolean;
  files: AcceptedFiles;
  /**
   * El cliente lo ve siempre: se muestra solo, con cada archivo que pase la revisión.
   * Desde el 3 de diciembre de 2026 (pedido del usuario) lo tienen todos los tipos.
   */
  alwaysVisible?: boolean;
};

/** Archivos que acepta cada tipo de registro. `office`: Word, Excel y PowerPoint modernos, sin macros. */
export type AcceptedFiles = { pdf: boolean; image: boolean; office?: boolean };

const recordType = <F extends Fields>(type: RecordType<F>) => type;

const ordered = (from: string, to: string, path: string, message: string): FieldIssue[] =>
  from && to && to < from ? [{ path: [path], message }] : [];

export const recordTypes = {
  documento: recordType({
    name: "Documento",
    plural: "Documentos",
    fields: documentFields,
    title: (d) => d.nombre,
    needsFile: () => true,
    files: { pdf: true, image: true, office: true },
    alwaysVisible: true,
  }),
  tramite: recordType({
    name: "Avance del trámite",
    plural: "Legalización",
    fields: procedureFields,
    title: (d) => d.titulo,
    sortDate: (d) => d.fecha,
    needsFile: () => false,
    files: { pdf: true, image: true },
    alwaysVisible: true,
  }),
  certificacion: recordType({
    name: "Certificación",
    plural: "Certificaciones",
    fields: certificationFields,
    title: (d) => d.nombre,
    issues: (d) => [
      ...(d.estado === "emitida" && !d.emision
        ? [{ path: ["emision"], message: "Fecha de emisión: es obligatoria si la certificación fue emitida" }]
        : []),
      ...ordered(d.emision, d.vencimiento, "vencimiento", "Fecha de vencimiento: no puede ser antes de la emisión"),
    ],
    needsFile: (d) => d.estado === "emitida",
    files: { pdf: true, image: true },
    alwaysVisible: true,
  }),
  equipo: recordType({
    name: "Equipo",
    plural: "Equipos",
    fields: equipmentFields,
    title: (d) => [d.tipo, d.marca, d.modelo].filter(Boolean).join(" "),
    needsFile: () => false,
    files: { pdf: true, image: false },
    alwaysVisible: true,
  }),
  garantia: recordType({
    name: "Garantía",
    plural: "Garantías",
    fields: warrantyFields,
    title: (d) => d.titulo,
    issues: (d) => ordered(d.inicio, d.fin, "fin", "Hasta: no puede ser antes de la fecha de inicio"),
    needsFile: () => true,
    files: { pdf: true, image: true },
    alwaysVisible: true,
  }),
  foto: recordType({
    name: "Foto",
    plural: "Registro fotográfico",
    fields: photoFields,
    title: (d) => d.descripcion,
    sortDate: (d) => d.fecha,
    needsFile: () => true,
    files: { pdf: false, image: true },
    alwaysVisible: true,
  }),
  mantenimiento: recordType({
    name: "Visita de mantenimiento",
    plural: "Mantenimiento",
    fields: maintenanceFields,
    title: (d) => [optionLabel(maintenanceFields.tipo, d.tipo), d.fecha].filter(Boolean).join(", "),
    sortDate: (d) => d.fecha,
    needsFile: () => false,
    files: { pdf: true, image: true },
    alwaysVisible: true,
  }),
};

export type RecordData = { [K in RecordKind]: Values<(typeof recordTypes)[K]["fields"]> };

// Si falta un tipo, TypeScript muestra un error aquí.
recordTypes satisfies Record<RecordKind, unknown>;

/** Vista sin tipo exacto, para el código que sirve para todos los registros. */
export type AnyRecordType = Omit<RecordType<Fields>, "title" | "sortDate" | "issues" | "needsFile"> & {
  title: (data: AnyValues) => string;
  sortDate?: (data: AnyValues) => string;
  issues?: (data: AnyValues) => FieldIssue[];
  needsFile: (data: AnyValues) => boolean;
};

export function getRecordType(kind: RecordKind): AnyRecordType {
  return recordTypes[kind] as unknown as AnyRecordType;
}

export function recordTitle(kind: RecordKind, data: AnyValues) {
  const type = getRecordType(kind);
  return type.title(data) || `${type.name} sin nombre`;
}

/** Lo que falta para mostrar un registro al cliente, sin contar sus archivos. */
export function recordIssues(kind: RecordKind, data: AnyValues): FieldIssue[] {
  const type = getRecordType(kind);
  return [...findIssues(type.fields, data), ...(type.issues?.(data) ?? [])];
}

/** Lo que falta para mostrar un proyecto al cliente. */
export function projectIssues(data: ProjectInfo): FieldIssue[] {
  const issues = findIssues(projectInfoFields, data as AnyValues);
  if ((data.potencia === null) !== (data.unidad === "")) {
    issues.push({ path: ["unidad"], message: "Potencia: escriba el valor y la unidad, o deje los dos vacíos" });
  }
  return issues;
}

/** Los más recientes primero. Sin fecha, en orden alfabético. */
export function sortRecords<T extends { kind: RecordKind; data: AnyValues }>(records: readonly T[]): T[] {
  return records.toSorted((a, b) => {
    const byKind = recordKinds.indexOf(a.kind) - recordKinds.indexOf(b.kind);
    if (byKind !== 0) return byKind;
    const { sortDate, title } = getRecordType(a.kind);
    if (sortDate) return sortDate(b.data).localeCompare(sortDate(a.data));
    return title(a.data).localeCompare(title(b.data), "es");
  });
}
