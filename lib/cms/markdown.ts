import { youtubeId } from "@/lib/youtube";

// Reglas del texto con formato que se escribe en el CMS. Las fotos son
// referencias a la biblioteca: ![descripción](foto:código).

export const diagramNames = ["sistema", "dia-solar", "tipos"] as const;
export type DiagramName = (typeof diagramNames)[number];

export const DIAGRAM_PREFIX = "diagrama:";
export const PHOTO_PREFIX = "foto:";

export function isDiagram(name: string): name is DiagramName {
  return (diagramNames as readonly string[]).includes(name);
}

const IMAGE = /!\[([^\]]*)\]\(\s*<?([^)\s>]*)>?[^)]*\)/g;
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;

/** Convierte un subtítulo en ancla: "¿Qué es un excedente?" → "que-es-un-excedente". */
export function headingId(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Subtítulos (##) para el índice. */
export function markdownSections(body: string) {
  return [...body.matchAll(/^## +(.+?) *$/gm)].map(([, heading]) => {
    const title = heading.replace(/[*_`]/g, "");
    return { id: headingId(title), title };
  });
}

/** Fotos de la biblioteca que usa el texto, sin repetir. */
export function markdownPhotoIds(body: string): string[] {
  const ids = [...body.matchAll(IMAGE)]
    .map(([, , src]) => src)
    .filter((src) => src.startsWith(PHOTO_PREFIX))
    .map((src) => src.slice(PHOTO_PREFIX.length))
    .filter((id) => UUID.test(id));
  return [...new Set(ids)];
}

/**
 * Agrega la dirección de cada foto de la biblioteca: foto:código pasa a ser
 * foto:/medios/…. El sitio solo muestra las fotos con esta marca, sin importar
 * dónde estén guardadas. Las que no existen se quitan.
 */
export function resolveMarkdown(body: string, photoUrl: (assetId: string) => string | undefined) {
  return body.replace(IMAGE, (image, alt: string, src: string) => {
    if (!src.startsWith(PHOTO_PREFIX)) return image;
    const url = photoUrl(src.slice(PHOTO_PREFIX.length));
    return url ? `![${alt}](${PHOTO_PREFIX}${url})` : "";
  });
}

/** Lo que hay que corregir antes de publicar el texto. */
export function markdownIssues(body: string): string[] {
  const issues: string[] = [];

  for (const [, alt, src] of body.matchAll(IMAGE)) {
    if (!alt.trim()) issues.push(`Describa la imagen "${src}" entre los corchetes: ![descripción](…)`);
    if (src.startsWith(DIAGRAM_PREFIX)) {
      const name = src.slice(DIAGRAM_PREFIX.length);
      if (!isDiagram(name)) issues.push(`No existe el diagrama "${name}". Opciones: ${diagramNames.join(", ")}`);
    } else if (src.startsWith(PHOTO_PREFIX)) {
      if (!UUID.test(src.slice(PHOTO_PREFIX.length))) issues.push("Hay una foto mal escrita. Quítela y agréguela de nuevo");
    } else if (!youtubeId(src)) {
      issues.push(`"${src}" no es válido. Agregue una foto de la biblioteca, un video de YouTube o un diagrama`);
    }
  }
  if (/!\[[^\]]*\]\s*\[/.test(body)) issues.push("Use el botón para agregar fotos");
  if (/^# /m.test(body)) issues.push("Use ## para los subtítulos. El título principal ya está en la página");
  // El sitio muestra el HTML como texto: casi siempre es un error al pegar.
  if (/<\/?[a-z][a-z0-9-]*(?:\s[^>]*)?>/i.test(body)) issues.push("Quite el código HTML. Use solo texto y formato Markdown");

  const sections = markdownSections(body);
  if (new Set(sections.map((section) => section.id)).size !== sections.length) {
    issues.push("Hay dos subtítulos (##) iguales. Cambie uno");
  }
  return issues;
}
