// Uso de las fotos y videos optimizados en el sitio.
// Los archivos y sus dimensiones vienen de media.generated.ts (npm run media).

import { mediaImages, mediaVideos } from "./media.generated";

export type MediaImageId = keyof typeof mediaImages;
export type MediaImage = (typeof mediaImages)[MediaImageId];

export function img(id: MediaImageId): MediaImage {
  return mediaImages[id];
}

/** Video de fondo del Inicio. No se atribuye a un proyecto: el video no indica cuál es. */
export const heroVideo = mediaVideos.hero;

type Gallery = { images: MediaImageId[]; note?: string };

/** Galerías por proyecto. Los proyectos sin entrada no muestran galería. */
export const projectGalleries: Partial<Record<string, Gallery>> = {
  "gd1-tauramena": {
    images: [
      "tauramena-parque",
      "tauramena-transformacion",
      "tauramena-filas",
      "tauramena-entrega",
      "tauramena-equipo",
    ],
  },
  "gd-bess-mani": {
    images: ["mani-completo", "mani-planta", "mani-inversores", "mani-casa-maquinas", "mani-bess"],
    note: "Renders del diseño. El proyecto está en desarrollo.",
  },

  // Fotos verificadas con la pág. 5 del brochure y el GPS de las originales.
  // Detalle en docs/fotos-proyectos.md
  "colegio-politecnico": {
    images: ["obra-urbana-2", "obra-urbana", "dji-0907", "dji-0911", "obra-urbana-cenital"],
  },
  "rio-de-piedras": { images: ["obra-rural", "obra-rural-2", "obra-rural-3", "obra-planta"] },
  "eco-sun": { images: ["eco-sun-plano"], note: "Plano del diseño: vista general de la canalización." },
  "hotel-villamizar": { images: ["villamizar-paneles"] },
  "hotel-herblan": { images: ["herblan-paneles", "herblan-fachada"] },
  "alcaldia-la-esperanza": { images: ["esperanza-cubierta"] },
  "impresion-digital": { images: ["impresion-paneles"] },
};

type ProjectVideo = { id: keyof typeof mediaVideos; title: string; caption: string };

/** Videos por proyecto (se muestran con controles en la ficha). */
// TODO(confirmar): el clip DJI_0026 viene de la carpeta de la agencia; por la
// celda de transformación coincide con GD1 Tauramena.
export const projectVideos: Partial<Record<string, ProjectVideo>> = {
  // Verificado: el GPS del video coincide con el de las fotos del colegio.
  "colegio-politecnico": {
    id: "obra-cubiertas",
    title: "Sistema sobre cubiertas",
    caption: "Vista aérea de los paneles sobre las cubiertas.",
  },
  "gd1-tauramena": {
    id: "tauramena-montaje",
    title: "Montaje de la celda de transformación",
    caption: "Izaje y montaje de la celda de transformación con grúa, vista desde dron.",
  },
};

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

/** Primera imagen de la galería de un proyecto, para portadas. */
export function projectCover(slug: string) {
  const first = projectGalleries[slug]?.images[0];
  return first ? img(first) : undefined;
}

export const audienceImages: Record<string, MediaImageId> = {
  Empresas: "obra-urbana",
  Fincas: "obra-rural",
  Industrias: "obra-planta",
};
