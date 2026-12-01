import { z } from "zod";

import { youtubeId } from "@/lib/youtube";

// Datos de un proyecto del portafolio público. No tienen relación con los
// proyectos privados de los clientes (fase 4).

/** Súbala cuando cambie la estructura y agregue la conversión de las revisiones anteriores. */
export const PROJECT_SCHEMA_VERSION = 1;

export const projectStatuses = ["culminado", "en-tramites", "en-desarrollo"] as const;
export const projectKinds = ["on-grid", "generacion-distribuida", "hibrido", "diseno"] as const;
export const powerUnits = ["kW", "kWp"] as const;

export const MAX_GALLERY = 20;
export const MAX_SPECS = 20;

export const MAX_SLUG = 80;

export function isSlug(value: string) {
  return value.length <= MAX_SLUG && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

const text = (max: number) => z.string().trim().max(max, `Use máximo ${max} caracteres.`);

const videoSchema = z.discriminatedUnion("source", [
  z.strictObject({ source: z.literal("archivo"), assetId: z.uuid(), title: text(120), caption: text(300) }),
  z.strictObject({ source: z.literal("youtube"), url: text(200), title: text(120), caption: text(300) }),
]);

/** Borrador: puede estar incompleto, pero siempre tiene la misma estructura y límites. */
export const projectDraftSchema = z.strictObject({
  slug: text(MAX_SLUG),
  name: text(120),
  scope: text(1200),
  details: text(1200),
  status: z.enum(projectStatuses),
  power: z.number().positive("La potencia debe ser mayor que 0.").max(10_000_000).nullable(),
  powerUnit: z.enum(powerUnits),
  kinds: z.array(z.enum(projectKinds)).max(projectKinds.length),
  featured: z.boolean(),
  specs: z.array(z.strictObject({ label: text(80), value: text(200) })).max(MAX_SPECS),
  gallery: z.array(z.strictObject({ assetId: z.uuid(), alt: text(250) })).max(MAX_GALLERY),
  galleryNote: text(300),
  video: videoSchema.nullable(),
});

export type ProjectData = z.infer<typeof projectDraftSchema>;

/** Reglas para publicar. El texto va sin HTML: el sitio siempre usa su propio diseño. */
export const projectPublishSchema = projectDraftSchema.superRefine((project, ctx) => {
  const issue = (path: (string | number)[], message: string) =>
    ctx.addIssue({ code: "custom", path, message });

  if (!isSlug(project.slug)) {
    issue(["slug"], "Use minúsculas, números y guiones, sin tildes, eñes ni espacios.");
  }
  if (!project.name) issue(["name"], "Escriba el nombre.");
  if (!project.scope) issue(["scope"], "Escriba el alcance.");
  if (project.power === null) issue(["power"], "Escriba la potencia.");
  if (new Set(project.kinds).size !== project.kinds.length) issue(["kinds"], "Hay tipos repetidos.");

  project.specs.forEach((spec, i) => {
    if (!spec.label || !spec.value) issue(["specs", i], "Complete el dato y su valor, o quite la fila.");
  });
  project.gallery.forEach((photo, i) => {
    if (!photo.alt) issue(["gallery", i, "alt"], "Describa la foto para quienes usan lector de pantalla.");
  });
  if (new Set(project.gallery.map((photo) => photo.assetId)).size !== project.gallery.length) {
    issue(["gallery"], "Hay fotos repetidas.");
  }

  if (project.video) {
    if (!project.video.title) issue(["video", "title"], "Escriba el título del video.");
    if (project.video.source === "youtube" && !youtubeId(project.video.url)) {
      issue(["video", "url"], "Pegue el enlace de un video de YouTube.");
    }
  }
});

/** Archivos que usa una revisión. Mientras exista la revisión, no se pueden borrar. */
export function projectAssetIds(project: ProjectData): string[] {
  const ids = project.gallery.map((photo) => photo.assetId);
  if (project.video?.source === "archivo") ids.push(project.video.assetId);
  return [...new Set(ids)];
}
