// Fotos y videos fijos de las páginas. Los de cada proyecto están con sus datos.
// Los archivos y sus dimensiones vienen de media.generated.ts (npm run media).

import { mediaImages, mediaVideos } from "./media.generated";

export type MediaImageId = keyof typeof mediaImages;
export type MediaImage = (typeof mediaImages)[MediaImageId];

export function img(id: MediaImageId): MediaImage {
  return mediaImages[id];
}

/** Video de fondo del Inicio. No se atribuye a un proyecto: el video no indica cuál es. */
export const heroVideo = mediaVideos.hero;

/** Videos de la sección "En obra" del Inicio. */
export const homeVideos: { id: keyof typeof mediaVideos; title: string; caption: string }[] = [
  {
    id: "tauramena-vuelo",
    title: "Vuelo sobre GD1 Tauramena",
    caption: "Generador distribuido de 990 kW en operación.",
  },
  {
    id: "tauramena-montaje",
    title: "Montaje de la celda de transformación",
    caption: "Izaje con grúa durante la construcción.",
  },
  {
    id: "obra-cubiertas",
    title: "Sistemas sobre cubiertas urbanas",
    caption: "Paneles instalados sobre cubiertas metálicas.",
  },
];

/** Video vertical de presentación (con voz) para Nosotros. */
export const teamVideo = {
  id: "presentador" as const,
  title: "Conozca a TEAM ENERGY en obra",
};

export function video(id: keyof typeof mediaVideos) {
  return mediaVideos[id];
}

export const audienceImages: Record<string, MediaImageId> = {
  Empresas: "obra-urbana",
  Fincas: "obra-rural",
  Industrias: "obra-planta",
};
