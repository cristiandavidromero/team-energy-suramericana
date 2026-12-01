import type { projectKinds, projectStatuses, powerUnits } from "./cms/project-data";

// Proyectos como los muestra el sitio, sin importar de dónde vienen los datos.

export type ProjectStatus = (typeof projectStatuses)[number];
export type ProjectKind = (typeof projectKinds)[number];

export type ProjectImage = { src: string; alt: string; blurDataURL: string };

export type ProjectClip = { title: string; caption: string } & (
  | { source: "archivo"; src1080: string; src720: string; poster: string; blurDataURL: string }
  | { source: "youtube"; youtubeId: string }
);

export type Project = {
  slug: string;
  name: string;
  scope: string;
  /** Equipos. Vacío si no hay datos. */
  details: string;
  status: ProjectStatus;
  /** Potencia en la unidad de `powerUnit`. kW y kWp no se suman entre sí. */
  power: number;
  powerUnit: (typeof powerUnits)[number];
  /** El primero se muestra en la placa; vacío si no está definido. */
  kinds: ProjectKind[];
  featured: boolean;
  specs: { label: string; value: string }[];
  gallery: ProjectImage[];
  galleryNote: string;
  video: ProjectClip | null;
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

export function isProjectStatus(value: unknown): value is ProjectStatus {
  return typeof value === "string" && Object.hasOwn(statusLabel, value);
}

export function isProjectKind(value: unknown): value is ProjectKind {
  return typeof value === "string" && Object.hasOwn(kindLabel, value);
}

const nf = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });

/** Potencia legible con separador colombiano y su unidad (6.000 kW, 5,68 kWp). */
export function formatPower({ power, powerUnit }: Pick<Project, "power" | "powerUnit">) {
  return { value: nf.format(power), unit: powerUnit };
}

/** Equivalencia en MW o MWp, de 1.000 en adelante. */
export function formatPowerMega({ power, powerUnit }: Pick<Project, "power" | "powerUnit">) {
  return power >= 1000 ? `${nf.format(power / 1000)} ${powerUnit === "kWp" ? "MWp" : "MW"}` : null;
}

export type ProjectIndicators = {
  total: number;
  byStatus: Record<ProjectStatus, number>;
  /** Potencia de los proyectos culminados. Cada unidad se suma por separado. */
  completedPower: Record<Project["powerUnit"], number>;
};

/** Indicadores de los proyectos visibles en el sitio. */
export function projectIndicators(
  projects: readonly Pick<Project, "status" | "power" | "powerUnit">[],
): ProjectIndicators {
  const result: ProjectIndicators = {
    total: projects.length,
    byStatus: { culminado: 0, "en-tramites": 0, "en-desarrollo": 0 },
    completedPower: { kW: 0, kWp: 0 },
  };
  for (const { status, power, powerUnit } of projects) {
    result.byStatus[status] += 1;
    if (status === "culminado") result.completedPower[powerUnit] += power;
  }
  // Evita residuos como 1094.9600000000003.
  for (const unit of ["kW", "kWp"] as const) {
    result.completedPower[unit] = Math.round(result.completedPower[unit] * 100) / 100;
  }
  return result;
}
