import path from "node:path";

import { z } from "zod";

import { baseFields, cachedInProduction, readContentFolder } from "./content-files";
import { youtubeId } from "./youtube";

// Videos de content/videos/*.md. Guía de edición: content/videos/_LEEME.md

const videoSchema = z.strictObject({
  ...baseFields,
  titulo: z.string().min(1),
  resumen: z.string().min(1),
  youtube: z.string().refine((url) => youtubeId(url) !== undefined, "debe ser el enlace de un video de YouTube"),
});

export type Video = z.infer<typeof videoSchema> & { slug: string; youtubeId: string };

/** Videos de los archivos. Las páginas usan `getVideos` de lib/server/site-collections.ts. */
export const getFileVideos = cachedInProduction((): Video[] =>
  readContentFolder({
    dir: path.join(process.cwd(), "content", "videos"),
    folder: "content/videos",
    schema: videoSchema,
  }).map(({ slug, meta }) => ({ ...meta, slug, youtubeId: youtubeId(meta.youtube) ?? "" })),
);
