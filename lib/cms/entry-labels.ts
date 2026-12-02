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
