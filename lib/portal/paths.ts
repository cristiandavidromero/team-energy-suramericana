import type { Route } from "next";

import { recordKinds, type RecordKind } from "./kinds";

// Direcciones del portal y de su administración. Conocer una dirección no da
// acceso: cada página y cada servicio lo comprueban.

/** Nombre de cada módulo en las direcciones. */
export const kindSlug: Record<RecordKind, string> = {
  documento: "documentos",
  tramite: "legalizacion",
  certificacion: "certificaciones",
  equipo: "equipos",
  garantia: "garantias",
  foto: "fotos",
  mantenimiento: "mantenimiento",
};

export const kindFromSlug = (slug: string) => recordKinds.find((kind) => kindSlug[kind] === slug);

const join = (...parts: (string | undefined)[]) => parts.filter(Boolean).join("/") as Route;

/** Empresas (administradores). */
export const clientsPath = (organizationId?: string) => join("/admin/clientes", organizationId);

/** Proyectos de clientes (gestores). */
export const managedPath = (projectId?: string, section?: string, recordId?: string) =>
  join("/admin/proyectos-clientes", projectId, section, recordId);

/** Portal del cliente. */
export const portalPath = (projectId?: string, section?: string) => join("/mi-team-energy", projectId, section);

/** Archivo privado. */
export const filePath = (fileId: string) => `/api/v1/files/${fileId}`;
