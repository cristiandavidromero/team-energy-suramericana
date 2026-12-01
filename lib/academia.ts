import path from "node:path";

import { z } from "zod";

import { diagramNames, markdownSections, type DiagramName } from "./cms/markdown";
import { baseFields, cachedInProduction, contentError, readContentFolder } from "./content-files";

// Capítulos de content/academia/*.md. Guía de edición: content/academia/_LEEME.md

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

/** Agrega el índice y el tiempo de lectura, que se calculan con el texto. */
export function buildChapter(chapter: Omit<Chapter, "sections" | "minutes">): Chapter {
  return {
    ...chapter,
    sections: markdownSections(chapter.body),
    minutes: Math.max(1, Math.round(chapter.body.split(/\s+/).length / WORDS_PER_MINUTE)),
  };
}

/** Capítulos de los archivos. Las páginas usan `getChapters` de lib/server/site-collections.ts. */
export const getFileChapters = cachedInProduction((): Chapter[] =>
  readContentFolder({
    dir: path.join(process.cwd(), "content", "academia"),
    folder: FOLDER,
    schema: chapterSchema,
  }).map(({ file, number, slug, meta, body }) => {
    const chapter = buildChapter({
      number,
      slug,
      title: meta.titulo,
      summary: meta.resumen,
      reviewed: meta.revisado,
      diagram: meta.diagrama,
      sources: meta.fuentes,
      body,
    });
    if (new Set(chapter.sections.map((section) => section.id)).size !== chapter.sections.length) {
      throw contentError(FOLDER, file, "Hay dos subtítulos (##) iguales; cambie uno.");
    }
    return chapter;
  }),
);
