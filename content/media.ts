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
};

type ProjectVideo = { id: keyof typeof mediaVideos; title: string; caption: string };

/** Videos por proyecto (se muestran con controles en la ficha). */
// TODO(confirmar): el clip DJI_0026 viene de la carpeta de la agencia; por la
// celda de transformación coincide con GD1 Tauramena.
export const projectVideos: Partial<Record<string, ProjectVideo>> = {
  "gd1-tauramena": {
    id: "tauramena-montaje",
    title: "Montaje de la celda de transformación",
    caption: "Izaje y montaje de la celda de transformación con grúa, vista desde dron.",
  },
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
