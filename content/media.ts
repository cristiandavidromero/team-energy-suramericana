// Uso de las fotos y videos optimizados en el sitio.
// Los archivos y sus dimensiones vienen de media.generated.ts (npm run media).

import { mediaImages, mediaVideos } from "./media.generated";
import { formatPower, getProject } from "./projects";

export type MediaImageId = keyof typeof mediaImages;
export type MediaImage = (typeof mediaImages)[MediaImageId];

export function img(id: MediaImageId): MediaImage {
  return mediaImages[id];
}

const heroProject = getProject("gd1-tauramena");
const heroPower = heroProject ? formatPower(heroProject.powerKw) : undefined;

export const heroVideo = {
  ...mediaVideos.hero,
  projectSlug: "gd1-tauramena",
  caption: heroProject
    ? `Parque solar ${heroProject.name}, ${heroPower?.value} ${heroPower?.unit}`
    : "Parque solar GD1 Tauramena",
};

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

  // TODO(confirmar): asignación PROVISIONAL de tomas de dron de la agencia por
  // tipo de obra, a pedido del usuario. Él revisará cuál va en cuál.
  // Lista numerada para revisar: docs/fotos-provisionales.md
  "eco-sun": { images: ["obra-planta", "obra-planta-2", "dji-0939"] },
  "colegio-politecnico": { images: ["obra-urbana-2", "obra-urbana", "obra-urbana-cenital"] },
  "hotel-villamizar": { images: ["obra-urbana-3", "dji-0911", "dji-0916"] },
  "hotel-herblan": { images: ["dji-0907", "dji-0908", "dji-0912"] },
  "alcaldia-la-esperanza": { images: ["fly-105032", "fly-105048", "fly-105119"] },
  "impresion-digital": { images: ["obra-comercial", "obra-comercial-2", "obra-comercial-3"] },
  "rio-de-piedras": { images: ["obra-rural-2", "obra-rural", "obra-rural-3", "dji-0929"] },
};

type ProjectVideo = { id: keyof typeof mediaVideos; title: string; caption: string };

/** Videos por proyecto (se muestran con controles en la ficha). */
// TODO(confirmar): el clip DJI_0026 viene de la carpeta de la agencia; por la
// celda de transformación coincide con GD1 Tauramena.
export const projectVideos: Partial<Record<string, ProjectVideo>> = {
  // TODO(confirmar): provisional, ver docs/fotos-provisionales.md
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
    caption: "Generador distribuido de 1 MW en operación.",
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
