// Uso de las fotos y videos optimizados en el sitio.
// Los archivos y sus dimensiones vienen de media.generated.ts (npm run media).

import { mediaImages, mediaVideos } from "./media.generated";

export type MediaImageId = keyof typeof mediaImages;
export type MediaImage = (typeof mediaImages)[MediaImageId];

export function img(id: MediaImageId): MediaImage {
  return mediaImages[id];
}

export const heroVideo = {
  ...mediaVideos.hero,
  caption: "Parque solar GD1 Tauramena",
  projectSlug: "gd1-tauramena",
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

export const audienceImages: Record<string, MediaImageId> = {
  Empresas: "obra-urbana",
  Fincas: "obra-rural",
  Industrias: "obra-planta",
};
