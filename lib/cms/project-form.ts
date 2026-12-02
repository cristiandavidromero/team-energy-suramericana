import { MAX_SLUG, projectPublishSchema, type ProjectData } from "./project-data";

// Lo que maneja el editor de proyectos. La potencia es texto mientras se escribe.

export type ProjectDraft = Omit<ProjectData, "power"> & { power: string };

export const emptyProject: ProjectDraft = {
  slug: "",
  name: "",
  scope: "",
  details: "",
  status: "en-desarrollo",
  power: "",
  powerUnit: "kWp",
  kinds: [],
  featured: false,
  specs: [],
  gallery: [],
  galleryNote: "",
  video: null,
};

/** Como se escribe en Colombia: punto para los miles y coma para los decimales. */
const POWER = /^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/;

/** `null` si está vacía y `undefined` si no se entiende. */
export function parsePower(text: string): number | null | undefined {
  const value = text.trim();
  if (!value) return null;
  if (!POWER.test(value)) return undefined;
  const power = Number(value.replaceAll(".", "").replace(",", "."));
  return power > 0 ? power : undefined;
}

export function toDraft(data: ProjectData): ProjectDraft {
  return { ...data, power: data.power === null ? "" : String(data.power).replace(".", ",") };
}

/** Datos para guardar, o `undefined` si la potencia no se entiende. */
export function fromDraft(draft: ProjectDraft): ProjectData | undefined {
  const power = parsePower(draft.power);
  return power === undefined ? undefined : { ...draft, power };
}

export type DraftIssue = { field: string; message: string };

/** Lo que falta para enviar a revisión. El servidor hace la misma comprobación. */
export function publishIssues(data: ProjectData): DraftIssue[] {
  const result = projectPublishSchema.safeParse(data);
  if (result.success) return [];
  return result.error.issues.map((issue) => {
    const [field, index] = issue.path;
    const place = typeof index !== "number" ? "" : field === "gallery" ? `Foto ${index + 1}: ` : `Dato ${index + 1}: `;
    return { field: String(field), message: place + issue.message };
  });
}

/** Dirección a partir del nombre: "Río de Piedras" queda como "rio-de-piedras". */
export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, MAX_SLUG)
    .replace(/^-+|-+$/g, "");
}

/** Copia de la lista con un elemento cambiado de lugar. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const copy = [...items];
  copy.splice(to, 0, ...copy.splice(from, 1));
  return copy;
}
