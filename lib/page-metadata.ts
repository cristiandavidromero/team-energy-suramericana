import type { Metadata } from "next";

/** Título, descripción y dirección principal de una página. */
export function pageMetadata(path: string, seo: { titulo: string; descripcion: string }): Metadata {
  return { alternates: { canonical: path }, title: seo.titulo, description: seo.descripcion };
}
