import path from "node:path";

import { z } from "zod";

import { baseFields, cachedInProduction, contentError, headingId, readContentFolder } from "./content-files";

// Capítulos de content/academia/*.md. Guía de edición: content/academia/_LEEME.md

export const diagramNames = ["sistema", "dia-solar", "tipos"] as const;
export type DiagramName = (typeof diagramNames)[number];

const FOLDER = "content/academia";
const WORDS_PER_MINUTE = 200;

const chapterSchema = z.strictObject({
  ...baseFields,
  titulo: z.string().min(1),
  resumen: z.string().min(1),
  diagrama: z.enum(diagramNames).optional(),
  fuentes: z.array(z.strictObject({ titulo: z.string().min(1), url: z.url() })).default([]),
});

export type Chapter = {
  number: number;
  slug: string;
  title: string;
  summary: string;
  /** Fecha de la última revisión, AAAA-MM-DD. */
  reviewed: string;
  diagram?: DiagramName;
  sources: { titulo: string; url: string }[];
  body: string;
  /** Subtítulos (##) del capítulo, para el índice. */
  sections: { id: string; title: string }[];
  minutes: number;
};

/** Capítulos publicados, en orden. */
export const getChapters = cachedInProduction((): Chapter[] =>
  readContentFolder({
    dir: path.join(process.cwd(), "content", "academia"),
    folder: FOLDER,
    schema: chapterSchema,
  }).map(({ file, number, slug, meta, body }) => {
    const sections = [...body.matchAll(/^## +(.+?) *$/gm)].map(([, heading]) => {
      const title = heading.replace(/[*_`]/g, "");
      return { id: headingId(title), title };
    });
    if (new Set(sections.map((s) => s.id)).size !== sections.length) {
      throw contentError(FOLDER, file, "Hay dos subtítulos (##) iguales; cambie uno.");
    }

    return {
      number,
      slug,
      title: meta.titulo,
      summary: meta.resumen,
      reviewed: meta.revisado,
      diagram: meta.diagrama,
      sources: meta.fuentes,
      body,
      sections,
      minutes: Math.max(1, Math.round(body.split(/\s+/).length / WORDS_PER_MINUTE)),
    };
  }),
);

export function getChapter(slug: string) {
  return getChapters().find((chapter) => chapter.slug === slug);
}
