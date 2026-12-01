import path from "node:path";

import { cacheLife } from "next/cache";
import { z } from "zod";

import { baseFields, cachedInProduction, readContentFile, readContentFolder } from "./content-files";

// Cursos de content/cursos/*.md. Guía de edición: content/cursos/_LEEME.md

const text = z.string().min(1);
const list = z.array(text).default([]);

const courseSchema = z
  .strictObject({
    ...baseFields,
    nombre: text,
    resumen: text,
    modalidad: z.enum(["Presencial", "Virtual", "Presencial y virtual"]),
    lugar: text,
    inicio: z.iso.date(),
    fin: z.iso.date().optional(),
    horario: text,
    duracion: text,
    /** Interruptor manual; además, se cierran solas después de `cierre`. */
    inscripciones: z.enum(["abiertas", "cerradas"]),
    /** Último día para inscribirse (hora de Colombia). */
    cierre: z.iso.date(),
    cupos: z.number().int().positive().optional(),
    /** Precio total por persona en pesos, con impuestos; 0 si es gratis. Sin este dato: "Precio por confirmar". */
    precio: z.number().int().nonnegative().optional(),
    dirigido_a: list,
    temario: list,
    requisitos: list,
    incluye: list,
  })
  .superRefine((course, ctx) => {
    if (course.fin && course.fin < course.inicio) {
      ctx.addIssue({ code: "custom", path: ["fin"], message: "no puede ser antes de inicio" });
    }
    if (course.cierre > course.inicio) {
      ctx.addIssue({ code: "custom", path: ["cierre"], message: "no puede ser después de inicio" });
    }
  });

export type Course = z.infer<typeof courseSchema> & {
  slug: string;
  body: string;
  /** Curso ficticio para ver el diseño; nunca sale en producción. */
  example: boolean;
};

/**
 * Cursos publicados, en orden. Si no hay ninguno, en desarrollo se muestra el
 * ejemplo ficticio; en producción la lista queda vacía.
 */
export const getCourses = cachedInProduction((): Course[] => {
  const options = {
    dir: path.join(process.cwd(), "content", "cursos"),
    folder: "content/cursos",
    schema: courseSchema,
  };
  const courses = readContentFolder(options).map(({ slug, meta, body }) => ({ ...meta, slug, body, example: false }));
  if (courses.length > 0 || process.env.NODE_ENV !== "development") return courses;

  const { slug, meta, body } = readContentFile(options, "_00-ejemplo.md");
  return [{ ...meta, slug, body, example: true }];
});

export function getCourse(slug: string) {
  return getCourses().find((course) => course.slug === slug);
}

const bogotaDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Bogota",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Fecha de hoy en Colombia, AAAA-MM-DD. */
export function todayInBogota() {
  return bogotaDay.format(new Date());
}

/** Igual, para las páginas: se actualiza cada hora. El envío del formulario usa la fecha exacta. */
export async function cachedToday() {
  "use cache";
  cacheLife("hours");
  return todayInBogota();
}

export function isOpen(course: Pick<Course, "inscripciones" | "cierre">, today: string) {
  return course.inscripciones === "abiertas" && today <= course.cierre;
}
