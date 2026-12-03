import type { EntryState } from "@/lib/server/content";

export const visibilityLabel: Record<EntryState["visibility"], string> = {
  sin_publicar: "Sin publicar",
  publicado: "Visible en el sitio",
  oculto: "Oculto del sitio",
};

export const draftLabel: Record<EntryState["draft"], string> = {
  sin_cambios: "Sin cambios por publicar",
  borrador: "Borrador sin enviar",
  en_revision: "En revisión",
};

/** Lo que pasa al eliminar un contenido, según lo que ve el público. */
export function deleteWarning(visibility: "sin_publicar" | "publicado" | "oculto") {
  return `${visibility === "publicado" ? "Deja de aparecer en el sitio de inmediato y s" : "S"}e borra para siempre, con todas sus versiones. Sus fotos y videos quedan en la biblioteca. No se puede deshacer.`;
}
