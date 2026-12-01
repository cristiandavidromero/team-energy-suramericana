// Portafolio inicial. Fuente: brochure 2026 (docs/brief.md §4).
// Estados actualizados por la empresa en diciembre de 2026: todos culminados,
// excepto GD + BESS Maní, que está en desarrollo.
//
// Este archivo solo se usa mientras CMS_PROJECTS no está activo. También es el
// origen de `npm run cms:importar`. Después de activar el CMS, editarlo no
// cambia el sitio: los proyectos se editan en /admin/proyectos.

import type { Project } from "@/lib/projects";

import { mediaImages, mediaVideos } from "./media.generated";

type MediaImageId = keyof typeof mediaImages;
type MediaVideoId = keyof typeof mediaVideos;

export type FileProject = Pick<Project, "slug" | "name" | "scope" | "status" | "power" | "kinds"> &
  Partial<Pick<Project, "details" | "powerUnit" | "featured" | "galleryNote">> & {
    gallery: MediaImageId[];
    video?: { id: MediaVideoId; title: string; caption: string };
  };

const FULL_SCOPE =
  "Ingeniería, suministro, instalación, trámites, pruebas y puesta en marcha de sistema solar fotovoltaico on grid.";

// Fotos verificadas con la pág. 5 del brochure y el GPS de las originales
// (docs/fotos-proyectos.md).
export const fileProjects: FileProject[] = [
  {
    slug: "gd-bess-mani",
    name: "GD + BESS Maní",
    scope: "Diseño detallado de sistema solar de generación distribuida de 6 MWp llamado GD Maní.",
    status: "en-desarrollo",
    // TODO(confirmar): aquí son 6.000 kW, y el alcance dice 6 MWp.
    power: 6000,
    kinds: ["generacion-distribuida", "diseno"],
    featured: true,
    gallery: ["mani-completo", "mani-planta", "mani-inversores", "mani-casa-maquinas", "mani-bess"],
    galleryNote: "Renders del diseño. El proyecto está en desarrollo.",
  },
  {
    slug: "eco-sun",
    name: "ECO SUN",
    scope:
      "Diseño integral de sistema fotovoltaico: diseño eléctrico, estudio de cargas, diseño SPT, sistema contra descargas atmosféricas, memorias de cálculo, diagramas unifilares, radicación y acompañamiento ante el operador de red.",
    status: "culminado",
    power: 3500,
    // La empresa lo sacó de "Diseño e ingeniería" (diciembre de 2026); falta definir su tipo.
    kinds: [],
    featured: true,
    gallery: ["eco-sun-plano"],
    galleryNote: "Plano del diseño: vista general de la canalización.",
  },
  {
    slug: "gd1-tauramena",
    name: "GD1 Tauramena",
    scope:
      "Instalación, trámites, pruebas y puesta en marcha de sistema solar fotovoltaico como generador distribuido de 990\u00a0kW.",
    status: "culminado",
    // Dato de la empresa (diciembre de 2026); el brochure dice 1.000 kW.
    power: 990,
    kinds: ["generacion-distribuida"],
    featured: true,
    gallery: [
      "tauramena-parque",
      "tauramena-transformacion",
      "tauramena-filas",
      "tauramena-entrega",
      "tauramena-equipo",
    ],
    // TODO(confirmar): el clip DJI_0026 viene de la carpeta de la agencia; por la
    // celda de transformación coincide con GD1 Tauramena.
    video: {
      id: "tauramena-montaje",
      title: "Montaje de la celda de transformación",
      caption: "Izaje y montaje de la celda de transformación con grúa, vista desde dron.",
    },
  },
  {
    slug: "colegio-politecnico",
    name: "Colegio Politécnico",
    scope: FULL_SCOPE,
    status: "culminado",
    power: 32,
    kinds: ["on-grid"],
    featured: true,
    gallery: ["obra-urbana-2", "obra-urbana", "dji-0907", "dji-0911", "obra-urbana-cenital"],
    // Verificado: el GPS del video coincide con el de las fotos del colegio.
    video: {
      id: "obra-cubiertas",
      title: "Sistema sobre cubiertas",
      caption: "Vista aérea de los paneles sobre las cubiertas.",
    },
  },
  {
    slug: "hotel-villamizar",
    name: "Hotel Villamizar",
    scope: FULL_SCOPE,
    status: "culminado",
    power: 25,
    kinds: ["on-grid"],
    gallery: ["villamizar-paneles"],
  },
  {
    slug: "hotel-herblan",
    name: "Hotel Herblan",
    scope: FULL_SCOPE,
    status: "culminado",
    power: 25,
    kinds: ["on-grid"],
    gallery: ["herblan-paneles", "herblan-fachada"],
  },
  {
    slug: "alcaldia-la-esperanza",
    name: "Alcaldía de La Esperanza",
    scope: FULL_SCOPE,
    status: "culminado",
    power: 12.96,
    kinds: ["on-grid"],
    gallery: ["esperanza-cubierta"],
  },
  {
    slug: "impresion-digital",
    name: "Impresión Digital",
    scope: FULL_SCOPE,
    status: "culminado",
    power: 10,
    kinds: ["on-grid"],
    gallery: ["impresion-paneles"],
  },
  {
    slug: "rio-de-piedras",
    name: "Río de Piedras",
    scope:
      "Ingeniería, suministro, instalación, trámites, pruebas y puesta en marcha de sistema solar fotovoltaico híbrido.",
    details:
      "5,68\u00a0kWp en paneles solares, 1 inversor SRNE de 5 kW y 2 baterías de litio SRNE de 100 Ah.",
    status: "culminado",
    // Dato de la empresa (diciembre de 2026); el brochure dice 2,5 kW y 5,2 kWp.
    power: 5.68,
    powerUnit: "kWp",
    kinds: ["hibrido"],
    gallery: ["obra-rural", "obra-rural-2", "obra-rural-3", "obra-planta"],
  },
];

/** Convierte un proyecto del archivo a la forma que usa el sitio. */
export function toProject({ gallery, video, ...project }: FileProject): Project {
  const clip = video && mediaVideos[video.id];
  return {
    details: "",
    powerUnit: "kW",
    featured: false,
    galleryNote: "",
    specs: [],
    ...project,
    gallery: gallery.map((id) => {
      const { src, alt, blurDataURL } = mediaImages[id];
      return { src, alt, blurDataURL };
    }),
    video:
      video && clip
        ? {
            source: "archivo",
            title: video.title,
            caption: video.caption,
            src1080: clip.src1080,
            src720: clip.src720,
            poster: clip.poster,
            blurDataURL: clip.blurDataURL,
          }
        : null,
  };
}
