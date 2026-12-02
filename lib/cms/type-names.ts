// Tipos de contenido del CMS. La base usa esta lista: al agregar uno, cree una
// migración. No cambie ni quite los nombres que ya existen.

/** Contenidos de los que puede haber varios. */
export const collectionTypes = [
  "proyecto",
  "producto",
  "articulo",
  "video",
  "curso",
  "resultado",
  "noticia",
  "testimonio",
] as const;

/** Secciones fijas: hay una sola de cada una. */
export const singleTypes = [
  "empresa",
  "pagina_inicio",
  "pagina_soluciones",
  "pagina_proyectos",
  "pagina_nosotros",
  "pagina_contacto",
  "pagina_catalogo",
  "pagina_academia",
  "pagina_resultados",
  "pagina_noticias",
  "entidades",
  "calculadora",
] as const;

export const contentTypes = [...collectionTypes, ...singleTypes] as const;

export type CollectionType = (typeof collectionTypes)[number];
export type SingleType = (typeof singleTypes)[number];
export type ContentType = (typeof contentTypes)[number];

export function isContentType(value: unknown): value is ContentType {
  return (contentTypes as readonly unknown[]).includes(value);
}

export function isSingleType(type: ContentType): type is SingleType {
  return (singleTypes as readonly string[]).includes(type);
}
