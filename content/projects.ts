// Portafolio de proyectos. Fuente: brochure 2026 (docs/brief.md §4).
// Estados actualizados por la empresa en diciembre de 2026: todos culminados,
// excepto GD + BESS Maní, que está en desarrollo.
// Faltan por proyecto: ubicación, año, sector y fotos (Hito 4).

export type ProjectStatus = "culminado" | "en-tramites" | "en-desarrollo";

export type ProjectKind = "on-grid" | "generacion-distribuida" | "hibrido" | "diseno";

export type Project = {
  slug: string;
  name: string;
  /** Alcance tal como aparece en el brochure. */
  scope: string;
  status: ProjectStatus;
  /** Potencia en kW, como figura en el brochure. */
  powerKw: number;
  /** Unidad que se muestra con la potencia; por defecto, kW. */
  powerUnit?: "kW" | "kWp";
  /** Tipos del proyecto. El primero se muestra en la placa y en la ficha; vacío si no está definido. */
  kinds: ProjectKind[];
  featured?: boolean;
  /** Notas técnicas adicionales. */
  details?: string;
};

export const statusLabel: Record<ProjectStatus, string> = {
  culminado: "Culminado",
  "en-tramites": "En trámites",
  "en-desarrollo": "En desarrollo",
};

export const kindLabel: Record<ProjectKind, string> = {
  "on-grid": "Sistema on grid",
  "generacion-distribuida": "Generación distribuida",
  hibrido: "Sistema híbrido",
  diseno: "Diseño e ingeniería",
};

const FULL_SCOPE =
  "Ingeniería, suministro, instalación, trámites, pruebas y puesta en marcha de sistema solar fotovoltaico on grid.";

export const projects: Project[] = [
  {
    slug: "gd-bess-mani",
    name: "GD + BESS Maní",
    scope: "Diseño detallado de sistema solar de generación distribuida de 6 MWp llamado GD Maní.",
    status: "en-desarrollo",
    powerKw: 6000,
    kinds: ["generacion-distribuida", "diseno"],
    featured: true,
  },
  {
    slug: "eco-sun",
    name: "ECO SUN",
    scope:
      "Diseño integral de sistema fotovoltaico: diseño eléctrico, estudio de cargas, diseño SPT, sistema contra descargas atmosféricas, memorias de cálculo, diagramas unifilares, radicación y acompañamiento ante el operador de red.",
    status: "culminado",
    powerKw: 3500,
    // La empresa lo sacó de "Diseño e ingeniería" (diciembre de 2026); falta definir su tipo.
    kinds: [],
    featured: true,
  },
  {
    slug: "gd1-tauramena",
    name: "GD1 Tauramena",
    scope:
      "Instalación, trámites, pruebas y puesta en marcha de sistema solar fotovoltaico como generador distribuido de 990 kW.",
    status: "culminado",
    // Dato de la empresa (diciembre de 2026); el brochure dice 1.000 kW.
    powerKw: 990,
    kinds: ["generacion-distribuida"],
    featured: true,
  },
  {
    slug: "colegio-politecnico",
    name: "Colegio Politécnico",
    scope: FULL_SCOPE,
    status: "culminado",
    powerKw: 32,
    kinds: ["on-grid"],
    featured: true,
  },
  {
    slug: "hotel-villamizar",
    name: "Hotel Villamizar",
    scope: FULL_SCOPE,
    status: "culminado",
    powerKw: 25,
    kinds: ["on-grid"],
  },
  {
    slug: "hotel-herblan",
    name: "Hotel Herblan",
    scope: FULL_SCOPE,
    status: "culminado",
    powerKw: 25,
    kinds: ["on-grid"],
  },
  {
    slug: "alcaldia-la-esperanza",
    name: "Alcaldía de La Esperanza",
    scope: FULL_SCOPE,
    status: "culminado",
    powerKw: 12.96,
    kinds: ["on-grid"],
  },
  {
    slug: "impresion-digital",
    name: "Impresión Digital",
    scope: FULL_SCOPE,
    status: "culminado",
    powerKw: 10,
    kinds: ["on-grid"],
  },
  {
    slug: "rio-de-piedras",
    name: "Río de Piedras",
    scope:
      "Ingeniería, suministro, instalación, trámites, pruebas y puesta en marcha de sistema solar fotovoltaico híbrido.",
    details:
      "5,68 kWp en paneles solares, 1 inversor SRNE de 5 kW y 2 baterías de litio SRNE de 100 Ah.",
    status: "culminado",
    // Dato de la empresa (diciembre de 2026); el brochure dice 2,5 kW y 5,2 kWp.
    powerKw: 5.68,
    powerUnit: "kWp",
    kinds: ["hibrido"],
  },
];

export const featuredProjects = projects.filter((p) => p.featured);

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}

export const projectStatuses = Object.keys(statusLabel) as ProjectStatus[];
export const projectKinds = Object.keys(kindLabel) as ProjectKind[];

export function isProjectStatus(value: unknown): value is ProjectStatus {
  return typeof value === "string" && value in statusLabel;
}

export function isProjectKind(value: unknown): value is ProjectKind {
  return typeof value === "string" && value in kindLabel;
}

const nf = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });

/** Potencia legible con separador colombiano y su unidad (6.000 kW, 5,68 kWp). */
export function formatPower({ powerKw, powerUnit = "kW" }: Pick<Project, "powerKw" | "powerUnit">) {
  return { value: nf.format(powerKw), unit: powerUnit };
}

/** Equivalencia en MW para potencias de 1.000 kW en adelante. */
export function formatPowerMw(kw: number) {
  return kw >= 1000 ? `${nf.format(kw / 1000)} MW` : null;
}
